import { Calendar } from 'lucide-react'

import { formatDisplayDate } from '../../../lib/date'
import { formatDueDate } from '../utils/dateUtils'

type DueDateBadgeProps = {
  dueDate: string
  isDone?: boolean
}

export function DueDateBadge({ dueDate, isDone = false }: DueDateBadgeProps) {
  const { text, status } = formatDueDate(dueDate)

  if (isDone) {
    const formattedDate = formatDisplayDate(dueDate)

    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-0.5 text-xs font-medium text-gray-600 dark:text-gray-300">
        <Calendar className="h-3 w-3 shrink-0" />
        <span>{formattedDate}</span>
      </span>
    )
  }

  const badgeStyles = {
    overdue:
      'bg-red-50 border-red-200 text-red-700 font-semibold dark:bg-red-950/60 dark:border-red-800 dark:text-red-300',
    today:
      'bg-amber-50 border-amber-200 text-amber-800 font-semibold dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300',
    tomorrow:
      'bg-amber-50/70 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300',
    upcoming:
      'bg-gray-100 border-gray-200 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200',
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs ${badgeStyles[status]}`}
    >
      <Calendar className="h-3 w-3 shrink-0" />
      <span>{text}</span>
    </span>
  )
}
