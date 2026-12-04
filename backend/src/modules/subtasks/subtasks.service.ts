import { NotFoundError } from '../../common/errors/httpErrors.js'
import { prisma } from '../../config/database.js'
import { emitToProject } from '../../config/socket.js'
import { logActivity } from '../activity/activity.repository.js'

import type { CreateSubtaskInput, UpdateSubtaskInput } from './subtasks.schema.js'
import {
  createSubtask as createSubtaskInDb,
  deleteSubtaskById,
  findSubtaskById,
  findSubtasksByTaskId,
  getNextSubtaskPosition,
  getTaskSubtaskSummary,
  updateSubtaskById,
} from './subtasks.repository.js'

export async function createSubtask(taskId: string, userId: string, input: CreateSubtaskInput) {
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

  const position = await getNextSubtaskPosition(taskId)

  const subtask = await createSubtaskInDb({
    taskId,
    title: input.title,
    position,
  })

  await logActivity({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    actorId: userId,
    action: 'TASK_UPDATED',
    entityType: 'TASK',
    entityId: taskId,
    metadata: {
      taskTitle: task.title,
      type: 'SUBTASK_CREATED',
      subtaskTitle: subtask.title,
    },
  })

  const summary = await getTaskSubtaskSummary(taskId)

  emitToProject(task.projectId, 'task:subtask_created', {
    taskId,
    subtask,
    summary,
  })

  return { subtask, summary }
}

export async function listSubtasks(taskId: string) {
  const [subtasks, summary] = await Promise.all([
    findSubtasksByTaskId(taskId),
    getTaskSubtaskSummary(taskId),
  ])

  return { subtasks, summary }
}

export async function updateSubtask(
  taskId: string,
  subtaskId: string,
  userId: string,
  input: UpdateSubtaskInput,
) {
  const existing = await findSubtaskById(subtaskId)

  if (!existing || existing.taskId !== taskId) {
    throw new NotFoundError('Subtask not found', 'SUBTASK_NOT_FOUND')
  }

  const subtask = await updateSubtaskById(subtaskId, input)

  if (input.completed !== undefined && input.completed !== existing.completed) {
    await logActivity({
      workspaceId: existing.task.project.workspaceId,
      projectId: existing.task.projectId,
      actorId: userId,
      action: 'TASK_UPDATED',
      entityType: 'TASK',
      entityId: taskId,
      metadata: {
        taskTitle: existing.task.title,
        type: input.completed ? 'SUBTASK_COMPLETED' : 'SUBTASK_REOPENED',
        subtaskTitle: subtask.title,
      },
    })
  }

  const summary = await getTaskSubtaskSummary(taskId)

  emitToProject(existing.task.projectId, 'task:subtask_updated', {
    taskId,
    subtask,
    summary,
  })

  return { subtask, summary }
}

export async function deleteSubtask(taskId: string, subtaskId: string) {
  const existing = await findSubtaskById(subtaskId)

  if (!existing || existing.taskId !== taskId) {
    throw new NotFoundError('Subtask not found', 'SUBTASK_NOT_FOUND')
  }

  await deleteSubtaskById(subtaskId)

  const summary = await getTaskSubtaskSummary(taskId)

  emitToProject(existing.task.projectId, 'task:subtask_deleted', {
    taskId,
    subtaskId,
    summary,
  })

  return {
    message: 'Subtask deleted successfully',
    summary,
  }
}
