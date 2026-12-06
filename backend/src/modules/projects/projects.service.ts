import { NotFoundError } from '../../common/errors/httpErrors.js'
import { prisma } from '../../config/database.js'

import type { CreateProjectInput, UpdateProjectInput } from './projects.schema.js'
import {
  createProject as createProjectInDb,
  deleteProjectById,
  findProjectById,
  findProjectsByWorkspace,
  updateProjectById,
} from './projects.repository.js'

export async function createProject(
  workspaceId: string,
  userId: string,
  input: CreateProjectInput,
) {
  return createProjectInDb({
    ...input,
    workspaceId,
    createdById: userId,
  })
}

export async function listProjects(workspaceId: string) {
  return findProjectsByWorkspace(workspaceId)
}

export async function getProject(projectId: string, workspaceId: string) {
  const project = await findProjectById(projectId, workspaceId)

  if (!project) {
    throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND')
  }

  return project
}

export async function updateProject(
  projectId: string,
  workspaceId: string,
  input: UpdateProjectInput,
) {
  const project = await findProjectById(projectId, workspaceId)

  if (!project) {
    throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND')
  }

  return updateProjectById(projectId, input)
}

export async function removeProject(projectId: string, workspaceId: string) {
  const project = await findProjectById(projectId, workspaceId)

  if (!project) {
    throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND')
  }

  await deleteProjectById(projectId)
}

export async function getProjectAnalytics(projectId: string, workspaceId: string) {
  const project = await findProjectById(projectId, workspaceId)

  if (!project) {
    throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND')
  }

  // Run analytics aggregations in parallel for minimal query latency
  const [
    statusGroups,
    priorityGroups,
    assigneeGroups,
    projectTasks,
    projectWorklogs,
    subtaskGroups,
  ] = await Promise.all([
    prisma.task.groupBy({
      by: ['status'],
      where: { projectId },
      _count: { id: true },
    }),
    prisma.task.groupBy({
      by: ['priority'],
      where: { projectId },
      _count: { id: true },
    }),
    prisma.task.groupBy({
      by: ['assigneeId'],
      where: { projectId },
      _count: { id: true },
    }),
    prisma.task.findMany({
      where: { projectId },
      select: { id: true, estimatedMinutes: true },
    }),
    prisma.worklog.findMany({
      where: { task: { projectId } },
      select: { taskId: true, userId: true, durationMinutes: true },
    }),
    prisma.subtask.groupBy({
      by: ['completed'],
      where: { task: { projectId } },
      _count: { id: true },
    }),
  ])

  const totalTasks = statusGroups.reduce((acc, curr) => acc + curr._count.id, 0)
  const doneCount = statusGroups.find((s) => s.status === 'DONE')?._count.id ?? 0
  const completionPercentage = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0

  const tasksByStatus = {
    BACKLOG: 0,
    TODO: 0,
    IN_PROGRESS: 0,
    IN_REVIEW: 0,
    DONE: 0,
  }
  for (const group of statusGroups) {
    tasksByStatus[group.status] = group._count.id
  }

  const tasksByPriority = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    URGENT: 0,
  }
  for (const group of priorityGroups) {
    tasksByPriority[group.priority] = group._count.id
  }

  // Time Tracking & Overtime Aggregations
  const loggedByTask = new Map<string, number>()
  const loggedByUser = new Map<string, number>()
  let totalLoggedMinutes = 0

  for (const log of projectWorklogs) {
    totalLoggedMinutes += log.durationMinutes
    loggedByTask.set(log.taskId, (loggedByTask.get(log.taskId) ?? 0) + log.durationMinutes)
    loggedByUser.set(log.userId, (loggedByUser.get(log.userId) ?? 0) + log.durationMinutes)
  }

  let totalEstimatedMinutes = 0
  let tasksWithEstimateCount = 0
  let overtimeTasksCount = 0

  for (const t of projectTasks) {
    if (t.estimatedMinutes !== null && t.estimatedMinutes > 0) {
      totalEstimatedMinutes += t.estimatedMinutes
      tasksWithEstimateCount += 1
      if ((loggedByTask.get(t.id) ?? 0) > t.estimatedMinutes) {
        overtimeTasksCount += 1
      }
    }
  }

  // Subtasks Aggregations
  const completedSubtasks = subtaskGroups.find((s) => s.completed)?._count.id ?? 0
  const incompleteSubtasks = subtaskGroups.find((s) => !s.completed)?._count.id ?? 0
  const totalSubtasks = completedSubtasks + incompleteSubtasks
  const subtaskCompletionPercentage =
    totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0

  // Populate user info for both workload & timeByMember in a single query
  const allUserIds = Array.from(
    new Set([
      ...assigneeGroups.map((g) => g.assigneeId).filter((id): id is string => Boolean(id)),
      ...Array.from(loggedByUser.keys()),
    ]),
  )

  const users =
    allUserIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: allUserIds } },
          select: { id: true, name: true, email: true },
        })
      : []
  const userMap = new Map(users.map((u) => [u.id, u]))

  const workload = assigneeGroups.map((g) => {
    if (!g.assigneeId) {
      return {
        userId: null,
        name: 'Unassigned',
        email: '',
        count: g._count.id,
      }
    }
    const user = userMap.get(g.assigneeId)

    return {
      userId: g.assigneeId,
      name: user?.name ?? 'Unknown',
      email: user?.email ?? '',
      count: g._count.id,
    }
  })

  const timeByMember = Array.from(loggedByUser.entries())
    .map(([userId, loggedMinutes]) => {
      const user = userMap.get(userId)
      return {
        userId,
        name: user?.name ?? 'Unknown',
        email: user?.email ?? '',
        loggedMinutes,
      }
    })
    .sort((a, b) => b.loggedMinutes - a.loggedMinutes)

  return {
    totalTasks,
    completedTasks: doneCount,
    completionPercentage,
    tasksByStatus,
    tasksByPriority,
    workload,
    timeTracking: {
      totalEstimatedMinutes,
      totalLoggedMinutes,
      tasksWithEstimateCount,
      overtimeTasksCount,
      timeByMember,
    },
    subtaskStats: {
      totalSubtasks,
      completedSubtasks,
      completionPercentage: subtaskCompletionPercentage,
    },
  }
}
