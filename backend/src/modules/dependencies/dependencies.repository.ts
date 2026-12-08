import { prisma } from '../../config/database.js'

const linkedTaskSelect = {
  id: true,
  title: true,
  status: true,
  priority: true,
}

export async function findTaskDependencies(taskId: string) {
  const [blockedByRows, blockingRows] = await Promise.all([
    prisma.taskDependency.findMany({
      where: { taskId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        taskId: true,
        blockingTaskId: true,
        createdAt: true,
        blockingTask: {
          select: linkedTaskSelect,
        },
      },
    }),
    prisma.taskDependency.findMany({
      where: { blockingTaskId: taskId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        taskId: true,
        blockingTaskId: true,
        createdAt: true,
        task: {
          select: linkedTaskSelect,
        },
      },
    }),
  ])

  return {
    blockedBy: blockedByRows.map((row) => ({
      dependencyId: row.id,
      task: row.blockingTask,
      createdAt: row.createdAt,
    })),
    blocking: blockingRows.map((row) => ({
      dependencyId: row.id,
      task: row.task,
      createdAt: row.createdAt,
    })),
  }
}

export async function findDependencyLink(taskId: string, blockingTaskId: string) {
  return prisma.taskDependency.findUnique({
    where: {
      taskId_blockingTaskId: {
        taskId,
        blockingTaskId,
      },
    },
  })
}

export async function findProjectDependencyEdges(projectId: string) {
  return prisma.taskDependency.findMany({
    where: {
      task: {
        projectId,
      },
    },
    select: {
      taskId: true,
      blockingTaskId: true,
    },
  })
}

export async function createDependencyLink(taskId: string, blockingTaskId: string) {
  return prisma.taskDependency.create({
    data: {
      taskId,
      blockingTaskId,
    },
    select: {
      id: true,
      taskId: true,
      blockingTaskId: true,
      createdAt: true,
      blockingTask: {
        select: linkedTaskSelect,
      },
    },
  })
}

export async function deleteDependencyLink(taskId: string, blockingTaskId: string) {
  return prisma.taskDependency.delete({
    where: {
      taskId_blockingTaskId: {
        taskId,
        blockingTaskId,
      },
    },
  })
}
