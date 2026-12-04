import { prisma } from '../../config/database.js'

type CreateSubtaskData = {
  taskId: string
  title: string
  position: number
}

type UpdateSubtaskData = {
  title?: string
  completed?: boolean
  position?: number
}

const subtaskSelect = {
  id: true,
  title: true,
  completed: true,
  position: true,
  taskId: true,
  createdAt: true,
  updatedAt: true,
}

export async function getNextSubtaskPosition(taskId: string): Promise<number> {
  const last = await prisma.subtask.findFirst({
    where: { taskId },
    orderBy: { position: 'desc' },
    select: { position: true },
  })

  return last ? last.position + 1 : 0
}

export async function createSubtask(data: CreateSubtaskData) {
  return prisma.subtask.create({
    data,
    select: subtaskSelect,
  })
}

export async function findSubtasksByTaskId(taskId: string) {
  return prisma.subtask.findMany({
    where: { taskId },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    select: subtaskSelect,
  })
}

export async function findSubtaskById(subtaskId: string) {
  return prisma.subtask.findUnique({
    where: { id: subtaskId },
    select: {
      ...subtaskSelect,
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

export async function updateSubtaskById(subtaskId: string, data: UpdateSubtaskData) {
  return prisma.subtask.update({
    where: { id: subtaskId },
    data,
    select: subtaskSelect,
  })
}

export async function deleteSubtaskById(subtaskId: string) {
  return prisma.subtask.delete({
    where: { id: subtaskId },
  })
}

export async function getTaskSubtaskSummary(taskId: string) {
  const [total, completed] = await Promise.all([
    prisma.subtask.count({ where: { taskId } }),
    prisma.subtask.count({ where: { taskId, completed: true } }),
  ])

  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0

  return {
    total,
    completed,
    progressPercent,
  }
}
