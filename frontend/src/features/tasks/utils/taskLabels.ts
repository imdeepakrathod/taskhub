import type { TaskPriority, TaskStatus } from '../types'

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: 'Backlog',
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  IN_REVIEW: 'In review',
  DONE: 'Done',
}

export const BOARD_STATUS_ORDER: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
}

/** Format raw status enum values (e.g. IN_REVIEW) into readable labels ("In review"). */
export function formatTaskStatus(status: string): string {
  return TASK_STATUS_LABELS[status as TaskStatus] ?? status.replace(/_/g, ' ')
}

/** Format raw priority enum values into readable sentence-case labels. */
export function formatTaskPriority(priority: string): string {
  return TASK_PRIORITY_LABELS[priority as TaskPriority] ?? priority
}
