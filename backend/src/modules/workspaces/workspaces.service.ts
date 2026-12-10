import { randomBytes } from 'node:crypto'

import { Prisma } from '../../generated/prisma/client.js'

import { createSlug } from '../../common/utils/slug.js'
import { prisma } from '../../config/database.js'
import { findActivitiesByWorkspace } from '../activity/activity.repository.js'

import type { CreateWorkspaceInput, UpdateWorkspaceInput } from './workspaces.schema.js'
import {
  createWorkspaceWithOwner,
  deleteWorkspaceById,
  findUserWorkspaces,
  updateWorkspaceById,
} from './workspaces.repository.js'

const MAX_SLUG_ATTEMPTS = 5

function createSlugCandidate(baseSlug: string, attempt: number): string {
  if (attempt === 0) {
    return baseSlug
  }

  const suffix = randomBytes(3).toString('hex')
  const truncatedBase = baseSlug.slice(0, 100 - suffix.length - 1)

  return `${truncatedBase}-${suffix}`
}

export async function createWorkspace(ownerId: string, input: CreateWorkspaceInput) {
  const baseSlug = createSlug(input.name)

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = createSlugCandidate(baseSlug, attempt)

    try {
      return await createWorkspaceWithOwner({
        name: input.name,
        slug,
        ownerId,
      })
    } catch (error: unknown) {
      const isUniqueConstraintError =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'

      if (!isUniqueConstraintError) {
        throw error
      }
    }
  }

  throw new Error('Unable to generate a unique workspace slug')
}

export async function listUserWorkspaces(userId: string) {
  const memberships = await findUserWorkspaces(userId)

  return memberships.map(({ role, workspace }) => ({
    ...workspace,
    role,
  }))
}

export async function updateWorkspace(workspaceId: string, input: UpdateWorkspaceInput) {
  return updateWorkspaceById(workspaceId, input.name)
}

export async function removeWorkspace(workspaceId: string) {
  await deleteWorkspaceById(workspaceId)
}

export async function getWorkspaceOverview(workspaceId: string) {
  const [projects, totalMembers, tasks, worklogAgg, recentActivities] = await Promise.all([
    prisma.project.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        updatedAt: true,
      },
    }),
    prisma.workspaceMember.count({
      where: { workspaceId },
    }),
    prisma.task.findMany({
      where: { project: { workspaceId } },
      select: {
        id: true,
        projectId: true,
        status: true,
        dueDate: true,
        estimatedMinutes: true,
        blockedBy: {
          select: {
            blockingTask: {
              select: { status: true },
            },
          },
        },
      },
    }),
    prisma.worklog.aggregate({
      where: { task: { project: { workspaceId } } },
      _sum: { durationMinutes: true },
    }),
    findActivitiesByWorkspace(workspaceId, 8),
  ])

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  let openTasks = 0
  let completedTasks = 0
  let overdueTasks = 0
  let blockedTasks = 0
  let totalEstimatedMinutes = 0

  type ProjectMetricBucket = {
    totalTasks: number
    openTasks: number
    completedTasks: number
    overdueTasks: number
    blockedTasks: number
  }
  const byProject = new Map<string, ProjectMetricBucket>()

  for (const t of tasks) {
    const bucket = byProject.get(t.projectId) ?? {
      totalTasks: 0,
      openTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
      blockedTasks: 0,
    }

    bucket.totalTasks += 1
    if (t.estimatedMinutes && t.estimatedMinutes > 0) {
      totalEstimatedMinutes += t.estimatedMinutes
    }

    if (t.status === 'DONE') {
      completedTasks += 1
      bucket.completedTasks += 1
    } else {
      openTasks += 1
      bucket.openTasks += 1

      if (t.dueDate && t.dueDate < todayStart) {
        overdueTasks += 1
        bucket.overdueTasks += 1
      }

      const isActivelyBlocked = t.blockedBy.some((dep) => dep.blockingTask.status !== 'DONE')
      if (isActivelyBlocked) {
        blockedTasks += 1
        bucket.blockedTasks += 1
      }
    }

    byProject.set(t.projectId, bucket)
  }

  const totalTasks = tasks.length
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const projectsHealth = projects.map((p) => {
    const stats = byProject.get(p.id) ?? {
      totalTasks: 0,
      openTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
      blockedTasks: 0,
    }
    const pct =
      stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0

    return {
      ...p,
      ...stats,
      completionPercentage: pct,
    }
  })

  return {
    summary: {
      totalProjects: projects.length,
      totalMembers,
      totalTasks,
      openTasks,
      completedTasks,
      completionPercentage,
      overdueTasks,
      blockedTasks,
      totalEstimatedMinutes,
      totalLoggedMinutes: worklogAgg._sum.durationMinutes ?? 0,
    },
    projectsHealth,
    recentActivities,
  }
}
