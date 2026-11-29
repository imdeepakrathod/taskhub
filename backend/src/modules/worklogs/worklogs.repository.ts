import { prisma } from '../../config/database.js'

type CreateWorklogData = {
  taskId: string
  userId: string
  durationMinutes: number
  description?: string | null
  loggedAt?: Date
}

const worklogSelect = {
  id: true,
  taskId: true,
  userId: true,
  durationMinutes: true,
  description: true,
  loggedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
}

export async function createWorklog(data: CreateWorklogData) {
  return prisma.worklog.create({
    data: {
      taskId: data.taskId,
      userId: data.userId,
      durationMinutes: data.durationMinutes,
      description: data.description,
      loggedAt: data.loggedAt ?? new Date(),
    },
    select: worklogSelect,
  })
}

export async function findWorklogsByTaskId(taskId: string) {
  return prisma.worklog.findMany({
    where: { taskId },
    orderBy: { loggedAt: 'desc' },
    select: worklogSelect,
  })
}

export async function findWorklogById(worklogId: string) {
  return prisma.worklog.findUnique({
    where: { id: worklogId },
    select: {
      ...worklogSelect,
      task: {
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
      },
    },
  })
}

export async function deleteWorklogById(worklogId: string) {
  return prisma.worklog.delete({
    where: { id: worklogId },
  })
}

export async function getTaskWorklogSummary(taskId: string) {
  const [task, worklogsAgg] = await Promise.all([
    prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        estimatedMinutes: true,
      },
    }),
    prisma.worklog.aggregate({
      where: { taskId },
      _sum: {
        durationMinutes: true,
      },
      _count: {
        id: true,
      },
    }),
  ])

  const totalLoggedMinutes = worklogsAgg._sum.durationMinutes ?? 0
  const estimatedMinutes = task?.estimatedMinutes ?? null
  const remainingMinutes =
    estimatedMinutes !== null ? Math.max(0, estimatedMinutes - totalLoggedMinutes) : null
  const progressPercent =
    estimatedMinutes !== null && estimatedMinutes > 0
      ? Math.round((totalLoggedMinutes / estimatedMinutes) * 100)
      : 0

  return {
    totalLoggedMinutes,
    estimatedMinutes,
    remainingMinutes,
    progressPercent,
    logCount: worklogsAgg._count.id,
  }
}
