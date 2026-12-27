import type { ActivityLog } from '../activity/types'

export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export type Workspace = {
  id: string
  name: string
  slug: string
  createdAt: string
  updatedAt: string
  role: WorkspaceRole
}

export type CreateWorkspaceInput = {
  name: string
}

export type ProjectHealthItem = {
  id: string
  name: string
  description: string | null
  updatedAt: string
  totalTasks: number
  openTasks: number
  completedTasks: number
  completionPercentage: number
  overdueTasks: number
  blockedTasks: number
}

export type AttentionTaskItem = {
  id: string
  title: string
  status: string
  priority: string
  dueDate: string | null
  isOverdue: boolean
  blockerCount: number
  project: {
    id: string
    name: string
  }
  assignee: {
    id: string
    name: string
  } | null
}

export type WorkspaceOverview = {
  summary: {
    totalProjects: number
    totalMembers: number
    totalTasks: number
    openTasks: number
    completedTasks: number
    completionPercentage: number
    overdueTasks: number
    blockedTasks: number
    totalEstimatedMinutes: number
    totalLoggedMinutes: number
  }
  projectsHealth: ProjectHealthItem[]
  needsAttention: AttentionTaskItem[]
  recentActivities: ActivityLog[]
}
