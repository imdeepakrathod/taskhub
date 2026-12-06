import { formatDueDate } from '../utils/dateUtils'

type DueDateBadgeProps = {
  dueDate: string
  isDone?: boolean
}

export function DueDateBadge({ dueDate, isDone = false }: DueDateBadgeProps) {
  const { text, status } = formatDueDate(dueDate)

  if (isDone) {
    const formattedDate = new Date(dueDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })

    return (
      <span className="inline-flex items-center gap-1 rounded bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:text-gray-400">
        <span>📅</span>
        <span>{formattedDate}</span>
      </span>
    )
  }

  const badgeStyles = {
    overdue:
      'bg-red-50 border-red-200 text-red-700 font-semibold dark:bg-red-950/60 dark:border-red-800 dark:text-red-300',
    today:
      'bg-amber-50 border-amber-200 text-amber-700 font-semibold dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300',
    tomorrow:
      'bg-amber-50/70 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300',
    upcoming:
      'bg-gray-50 border-gray-200 text-gray-600 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300',
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] ${badgeStyles[status]}`}
    >
      <span>📅</span>
      <span>{text}</span>
    </span>
  )
}
