import { formatMinutes } from '../../tasks/utils/timeTracking'
import { useProjectAnalytics } from '../hooks/useProjectAnalytics'

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

type ProjectAnalyticsViewProps = {
  workspaceId: string
  projectId: string
  projectName: string
}

export function ProjectAnalyticsView({
  workspaceId,
  projectId,
  projectName,
}: ProjectAnalyticsViewProps) {
  const { data: analytics, isLoading, error } = useProjectAnalytics(workspaceId, projectId)

  if (isLoading) {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400 py-8">
        Loading analytics for {projectName}...
      </p>
    )
  }

  if (error || !analytics) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-600 dark:text-red-400">
        Failed to load project analytics.
      </div>
    )
  }

  const {
    totalTasks,
    completedTasks,
    completionPercentage,
    tasksByStatus,
    tasksByPriority,
    workload,
    timeTracking,
    subtaskStats,
  } = analytics

  const inProgressCount = tasksByStatus.IN_PROGRESS + tasksByStatus.IN_REVIEW
  const urgentCount = tasksByPriority.URGENT + tasksByPriority.HIGH
  const unassignedCount = workload.find((w) => w.userId === null)?.count ?? 0

  const totalEstimatedMinutes = timeTracking?.totalEstimatedMinutes ?? 0
  const totalLoggedMinutes = timeTracking?.totalLoggedMinutes ?? 0
  const overtimeTasksCount = timeTracking?.overtimeTasksCount ?? 0
  const timeByMember = timeTracking?.timeByMember ?? []
  const timeUtilizationPct =
    totalEstimatedMinutes > 0 ? Math.round((totalLoggedMinutes / totalEstimatedMinutes) * 100) : 0
  const isOvertimeProject = totalEstimatedMinutes > 0 && totalLoggedMinutes > totalEstimatedMinutes

  const totalSubtasks = subtaskStats?.totalSubtasks ?? 0
  const completedSubtasks = subtaskStats?.completedSubtasks ?? 0
  const subtaskPct = subtaskStats?.completionPercentage ?? 0

  return (
    <div className="space-y-6">
      {/* 4 Primary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Completion Progress Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Completion Rate
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
              {completionPercentage}%
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              ({completedTasks}/{totalTasks} done)
            </span>
          </div>
          <div className="mt-3.5 h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all duration-500 rounded-full"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Total Tasks */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Total Tasks
          </div>
          <div className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-gray-100">
            {totalTasks}
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Across all columns</p>
        </div>

        {/* In Flight Tasks */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Active Work
          </div>
          <div className="mt-2 text-3xl font-extrabold text-blue-600 dark:text-blue-400">
            {inProgressCount}
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">In Progress or In Review</p>
        </div>

        {/* High / Urgent Priority */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            High & Urgent
          </div>
          <div className="mt-2 text-3xl font-extrabold text-red-600 dark:text-red-400">
            {urgentCount}
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Requiring immediate attention
          </p>
        </div>
      </div>

      {/* Time Tracking & Subtask Velocity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Budget & Worklogs Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <span>⏱️</span>
              <span>Time Budget & Worklogs</span>
            </h3>
            {overtimeTasksCount > 0 && (
              <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                ⚠️ {overtimeTasksCount} task{overtimeTasksCount === 1 ? '' : 's'} overtime
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3 border border-gray-100 dark:border-gray-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Total Logged
              </div>
              <div className="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {formatMinutes(totalLoggedMinutes)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3 border border-gray-100 dark:border-gray-800">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Total Estimated
              </div>
              <div className="mt-1 text-xl font-extrabold text-gray-900 dark:text-gray-100">
                {totalEstimatedMinutes > 0 ? formatMinutes(totalEstimatedMinutes) : '—'}
              </div>
            </div>
          </div>

          {totalEstimatedMinutes > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                <span>Budget Utilization</span>
                <span
                  className={
                    isOvertimeProject ? 'text-amber-600 dark:text-amber-400 font-bold' : ''
                  }
                >
                  {timeUtilizationPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOvertimeProject
                      ? 'bg-amber-500'
                      : timeUtilizationPct === 100
                        ? 'bg-emerald-500'
                        : 'bg-indigo-600 dark:bg-indigo-500'
                  }`}
                  style={{ width: `${Math.min(100, timeUtilizationPct)}%` }}
                />
              </div>
            </div>
          )}

          {timeByMember.length > 0 && (
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Hours by Contributor
              </div>
              {timeByMember.map((m) => {
                const pct =
                  totalLoggedMinutes > 0
                    ? Math.round((m.loggedMinutes / totalLoggedMinutes) * 100)
                    : 0
                return (
                  <div key={m.userId} className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-gray-700 dark:text-gray-300">
                      {m.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="w-24 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-semibold text-gray-800 dark:text-gray-200 w-14 text-right">
                        {formatMinutes(m.loggedMinutes)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Checklist / Subtask Velocity Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <span>☑️</span>
              <span>Subtask Checklist Progress</span>
            </h3>
            <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
              {totalSubtasks} items
            </span>
          </div>

          <div className="space-y-3 my-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
                {subtaskPct}%
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                ({completedSubtasks} completed of {totalSubtasks})
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
                style={{ width: `${subtaskPct}%` }}
              />
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {totalSubtasks === 0
                ? 'Break complex tasks down into checklist items inside task details to track granular execution.'
                : `${totalSubtasks - completedSubtasks} checklist item${
                    totalSubtasks - completedSubtasks === 1 ? '' : 's'
                  } remaining across the project.`}
            </p>
          </div>
        </div>
      </div>

      {/* Status & Priority Visual Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
            Status Distribution
          </h3>

          <div className="space-y-3">
            {[
              { label: 'To Do', count: tasksByStatus.TODO, color: 'bg-gray-400' },
              { label: 'In Progress', count: tasksByStatus.IN_PROGRESS, color: 'bg-blue-500' },
              { label: 'In Review', count: tasksByStatus.IN_REVIEW, color: 'bg-purple-500' },
              { label: 'Done', count: tasksByStatus.DONE, color: 'bg-green-500' },
            ].map((item) => {
              const pct = totalTasks > 0 ? Math.round((item.count / totalTasks) * 100) : 0

              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-gray-700 dark:text-gray-300">
                    <span className="flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${item.color}`} />
                      {item.label}
                    </span>
                    <span>
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Priority Breakdown</h3>

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: 'Urgent',
                count: tasksByPriority.URGENT,
                bg: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900',
              },
              {
                label: 'High',
                count: tasksByPriority.HIGH,
                bg: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900',
              },
              {
                label: 'Medium',
                count: tasksByPriority.MEDIUM,
                bg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900',
              },
              {
                label: 'Low',
                count: tasksByPriority.LOW,
                bg: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
              },
            ].map((p) => (
              <div
                key={p.label}
                className={`rounded-lg border p-3.5 flex flex-col justify-between ${p.bg}`}
              >
                <span className="text-xs font-semibold uppercase tracking-wider">{p.label}</span>
                <span className="text-2xl font-black mt-2">{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Team Workload Breakdown */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Team Workload</h3>
          {unassignedCount > 0 && (
            <span className="text-xs text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 rounded-full font-medium">
              {unassignedCount} unassigned tasks
            </span>
          )}
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {workload.map((member) => {
            const pct = totalTasks > 0 ? Math.round((member.count / totalTasks) * 100) : 0

            return (
              <div key={member.name} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {getInitials(member.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {member.name}
                    </p>
                    {member.email && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
                        {member.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 w-48">
                  <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                    {member.count} ({pct}%)
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
