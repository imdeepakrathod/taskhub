import { ForbiddenError, NotFoundError } from '../../common/errors/httpErrors.js'
import { prisma } from '../../config/database.js'
import { emitToProject } from '../../config/socket.js'
import { logActivity } from '../activity/activity.repository.js'

import type { CreateWorklogInput } from './worklogs.schema.js'
import {
  createWorklog as createWorklogInDb,
  deleteWorklogById,
  findWorklogById,
  findWorklogsByTaskId,
  getTaskWorklogSummary,
} from './worklogs.repository.js'

export async function createWorklog(taskId: string, userId: string, input: CreateWorklogInput) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      title: true,
      projectId: true,
      project: {
        select: {
          workspaceId: true,
        },
      },
    },
  })

  if (!task) {
    throw new NotFoundError('Task not found', 'TASK_NOT_FOUND')
  }

  const worklog = await createWorklogInDb({
    taskId,
    userId,
    durationMinutes: input.durationMinutes,
    description: input.description,
    loggedAt: input.loggedAt,
  })

  // Record in workspace activity trail
  await logActivity({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    actorId: userId,
    action: 'TASK_UPDATED',
    entityType: 'TASK',
    entityId: taskId,
    metadata: {
      taskTitle: task.title,
      type: 'WORKLOG_ADDED',
      durationMinutes: input.durationMinutes,
      description: input.description ?? undefined,
    },
  })

  const summary = await getTaskWorklogSummary(taskId)

  // Real-time WebSocket broadcast to project room
  emitToProject(task.projectId, 'task:worklog_added', {
    taskId,
    worklog,
    summary,
  })

  return { worklog, summary }
}

export async function listWorklogs(taskId: string) {
  const [worklogs, summary] = await Promise.all([
    findWorklogsByTaskId(taskId),
    getTaskWorklogSummary(taskId),
  ])

  return {
    worklogs,
    summary,
  }
}

export async function deleteWorklog(worklogId: string, userId: string, userRole?: string) {
  const worklog = await findWorklogById(worklogId)

  if (!worklog) {
    throw new NotFoundError('Worklog entry not found', 'WORKLOG_NOT_FOUND')
  }

  // Only the creator of the worklog or workspace OWNER/ADMIN can delete it
  const isAuthor = worklog.userId === userId
  const isPrivileged = userRole === 'OWNER' || userRole === 'ADMIN'

  if (!isAuthor && !isPrivileged) {
    throw new ForbiddenError(
      'You are not authorized to delete this worklog entry',
      'FORBIDDEN_WORKLOG_DELETE',
    )
  }

  await deleteWorklogById(worklogId)

  const summary = await getTaskWorklogSummary(worklog.taskId)

  // Real-time WebSocket broadcast to project room
  emitToProject(worklog.task.projectId, 'task:worklog_removed', {
    taskId: worklog.taskId,
    worklogId,
    summary,
  })

  return {
    message: 'Worklog entry removed successfully',
    summary,
  }
}
