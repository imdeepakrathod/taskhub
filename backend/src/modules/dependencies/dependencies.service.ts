import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/httpErrors.js'
import { prisma } from '../../config/database.js'
import { emitToProject } from '../../config/socket.js'
import { logActivity } from '../activity/activity.repository.js'

import {
  createDependencyLink,
  deleteDependencyLink,
  findDependencyLink,
  findProjectDependencyEdges,
  findTaskDependencies,
} from './dependencies.repository.js'
import type { AddDependencyInput } from './dependencies.schema.js'

/**
 * Depth-First Search (DFS) cycle detector on the directed blocking graph.
 * Edge `u -> v` means task `u` is blocked by task `v`.
 * Adding edge `taskId -> blockingTaskId` creates a cycle iff `taskId` is reachable from `blockingTaskId`.
 */
export function wouldCreateCycle(
  edges: { taskId: string; blockingTaskId: string }[],
  taskId: string,
  blockingTaskId: string,
): boolean {
  if (taskId === blockingTaskId) return true

  const adj = new Map<string, string[]>()
  for (const edge of edges) {
    const neighbors = adj.get(edge.taskId) ?? []
    neighbors.push(edge.blockingTaskId)
    adj.set(edge.taskId, neighbors)
  }

  const visited = new Set<string>()
  const stack: string[] = [blockingTaskId]

  while (stack.length > 0) {
    const current = stack.pop()!
    if (current === taskId) {
      return true
    }
    if (visited.has(current)) continue
    visited.add(current)

    const nextNodes = adj.get(current)
    if (nextNodes) {
      for (const next of nextNodes) {
        if (!visited.has(next)) {
          stack.push(next)
        }
      }
    }
  }

  return false
}

export async function listDependencies(taskId: string) {
  return findTaskDependencies(taskId)
}

export async function addDependency(taskId: string, userId: string, input: AddDependencyInput) {
  const { blockingTaskId } = input

  if (taskId === blockingTaskId) {
    throw new BadRequestError('A task cannot block itself', 'SELF_DEPENDENCY')
  }

  const [task, blockingTask] = await Promise.all([
    prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        title: true,
        projectId: true,
        project: { select: { workspaceId: true } },
      },
    }),
    prisma.task.findUnique({
      where: { id: blockingTaskId },
      select: {
        id: true,
        title: true,
        projectId: true,
      },
    }),
  ])

  if (!task || !blockingTask) {
    throw new NotFoundError('Task not found', 'TASK_NOT_FOUND')
  }

  if (task.projectId !== blockingTask.projectId) {
    throw new BadRequestError(
      'Dependencies can only be created between tasks in the same project',
      'CROSS_PROJECT_DEPENDENCY',
    )
  }

  const existing = await findDependencyLink(taskId, blockingTaskId)
  if (existing) {
    throw new ConflictError('This dependency already exists', 'DEPENDENCY_ALREADY_EXISTS')
  }

  // Run DFS cycle detection across project dependency graph
  const projectEdges = await findProjectDependencyEdges(task.projectId)
  if (wouldCreateCycle(projectEdges, taskId, blockingTaskId)) {
    throw new BadRequestError(
      `Adding "${blockingTask.title}" as a blocker creates a circular dependency loop`,
      'CIRCULAR_DEPENDENCY',
    )
  }

  const created = await createDependencyLink(taskId, blockingTaskId)

  await logActivity({
    workspaceId: task.project.workspaceId,
    projectId: task.projectId,
    actorId: userId,
    action: 'TASK_UPDATED',
    entityType: 'TASK',
    entityId: taskId,
    metadata: {
      taskTitle: task.title,
      type: 'DEPENDENCY_ADDED',
      blockingTaskTitle: blockingTask.title,
    },
  })

  emitToProject(task.projectId, 'task:dependency_updated', {
    taskId,
    blockingTaskId,
  })

  const updated = await findTaskDependencies(taskId)

  return {
    dependency: created,
    ...updated,
  }
}

export async function removeDependency(taskId: string, blockingTaskId: string) {
  const existing = await findDependencyLink(taskId, blockingTaskId)
  if (!existing) {
    throw new NotFoundError('Dependency link not found', 'DEPENDENCY_NOT_FOUND')
  }

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true },
  })

  await deleteDependencyLink(taskId, blockingTaskId)

  if (task) {
    emitToProject(task.projectId, 'task:dependency_updated', {
      taskId,
      blockingTaskId,
    })
  }

  const updated = await findTaskDependencies(taskId)

  return {
    message: 'Dependency removed successfully',
    ...updated,
  }
}
