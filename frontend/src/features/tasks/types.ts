export type TaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export type Task = {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  position: number
  dueDate: string | null
  estimatedMinutes?: number | null
  projectId: string
  assigneeId: string | null
  createdAt: string
  updatedAt: string
  assignee?: {
    id: string
    name: string
    email: string
  } | null
  taskLabels?: {
    label: {
      id: string
      name: string
      color: string
    }
  }[]
  worklogs?: {
    id: string
    durationMinutes: number
  }[]
  subtasks?: {
    id: string
    completed: boolean
  }[]
  blockedBy?: {
    id: string
    blockingTaskId: string
    blockingTask: {
      id: string
      title: string
      status: TaskStatus
    }
  }[]
}

export type TaskDependencyItem = {
  dependencyId: string
  task: {
    id: string
    title: string
    status: TaskStatus
    priority: TaskPriority
  }
  createdAt: string
}

export type TaskDependenciesResponse = {
  blockedBy: TaskDependencyItem[]
  blocking: TaskDependencyItem[]
}

export type Subtask = {
  id: string
  title: string
  completed: boolean
  position: number
  taskId: string
  createdAt: string
  updatedAt: string
}

export type SubtaskSummary = {
  total: number
  completed: number
  progressPercent: number
}

export type CreateSubtaskInput = {
  title: string
}

export type UpdateSubtaskInput = {
  title?: string
  completed?: boolean
  position?: number
}

export type Worklog = {
  id: string
  taskId: string
  userId: string
  durationMinutes: number
  description: string | null
  loggedAt: string
  createdAt: string
  updatedAt: string
  user: {
    id: string
    name: string
    email: string
  }
}

export type WorklogSummary = {
  totalLoggedMinutes: number
  estimatedMinutes: number | null
  remainingMinutes: number | null
  progressPercent: number
  logCount: number
}

export type CreateWorklogInput = {
  durationMinutes: number
  description?: string | null
  loggedAt?: string
}

export type CreateTaskInput = {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  dueDate?: string | null
  estimatedMinutes?: number | null
  assigneeId?: string | null
}

export type UpdateTaskInput = Partial<CreateTaskInput> & {
  position?: number
}
