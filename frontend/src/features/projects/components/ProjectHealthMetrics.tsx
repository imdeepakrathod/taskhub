import { Clock, ShieldAlert } from 'lucide-react'

type ProjectHealthMetricsProps = {
  openTasks: number
  totalTasks: number
  overdueTasks: number
  blockedTasks: number
}

/** Displays overdue, blocked, and open/total task badges for a project card. */
export function ProjectHealthBadges({
  openTasks,
  totalTasks,
  overdueTasks,
  blockedTasks,
}: ProjectHealthMetricsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {overdueTasks > 0 && (
        <span className="inline-flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300">
          <Clock className="h-3 w-3 shrink-0" />
          <span>{overdueTasks} overdue</span>
        </span>
      )}
      {blockedTasks > 0 && (
        <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <ShieldAlert className="h-3 w-3 shrink-0" />
          <span>{blockedTasks} blocked</span>
        </span>
      )}
      <span className="rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
        {openTasks} open / {totalTasks} total
      </span>
    </div>
  )
}

type ProjectCompletionBarProps = {
  completionPercentage: number
  totalTasks: number
}

/** Displays a project's task completion progress bar and percentage label. */
export function ProjectCompletionBar({
  completionPercentage,
  totalTasks,
}: ProjectCompletionBarProps) {
  const isComplete = completionPercentage === 100 && totalTasks > 0

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isComplete ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
          }`}
          style={{ width: `${completionPercentage}%` }}
        />
      </div>
      <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 w-10 text-right">
        {completionPercentage}%
      </span>
    </div>
  )
}
