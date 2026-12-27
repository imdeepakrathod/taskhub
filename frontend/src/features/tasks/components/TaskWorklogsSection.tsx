import { useState } from 'react'

import { formatDisplayDate } from '../../../lib/date'
import { useWorklogMutations, useWorklogs } from '../hooks/useWorklogs'
import { formatMinutes, getWorklogProgress, parseTimeToMinutes } from '../utils/timeTracking'
import { LogTimeModal } from './LogTimeModal'

type TaskWorklogsSectionProps = {
  taskId: string
  taskTitle: string
  estimatedMinutes?: number | null
  projectId: string
  currentUserId: string
  currentUserRole?: string
  onUpdateEstimatedMinutes: (minutes: number | null) => Promise<void>
}

export function TaskWorklogsSection({
  taskId,
  taskTitle,
  estimatedMinutes,
  projectId,
  currentUserId,
  currentUserRole,
  onUpdateEstimatedMinutes,
}: TaskWorklogsSectionProps) {
  const { data, isLoading } = useWorklogs(taskId)
  const { logWork, isLogging, deleteLog } = useWorklogMutations(taskId, projectId)

  const [isLogModalOpen, setIsLogModalOpen] = useState(false)
  const [isEditingEstimate, setIsEditingEstimate] = useState(false)
  const [estimateInput, setEstimateInput] = useState('')
  const [estimateError, setEstimateError] = useState<string | null>(null)

  const worklogs = data?.worklogs ?? []
  const summary = data?.summary
  const totalLogged = summary?.totalLoggedMinutes ?? 0
  const effectiveEstimate = summary?.estimatedMinutes ?? estimatedMinutes ?? null

  const progress = getWorklogProgress(totalLogged, effectiveEstimate)

  const handleStartEditEstimate = () => {
    setEstimateInput(effectiveEstimate ? formatMinutes(effectiveEstimate) : '')
    setEstimateError(null)
    setIsEditingEstimate(true)
  }

  const handleSaveEstimate = async () => {
    const trimmed = estimateInput.trim()
    if (!trimmed) {
      // Clear estimate
      await onUpdateEstimatedMinutes(null)
      setIsEditingEstimate(false)
      return
    }

    const parsed = parseTimeToMinutes(trimmed)
    if (parsed === null) {
      setEstimateError('Enter valid time (e.g., 4h, 2h 30m)')
      return
    }

    await onUpdateEstimatedMinutes(parsed)
    setIsEditingEstimate(false)
  }

  const handleDeleteWorklog = async (worklogId: string) => {
    if (confirm('Are you sure you want to delete this worklog entry?')) {
      await deleteLog(worklogId)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
          <span>⏱️</span>
          <span>Time Tracking</span>
        </h4>

        <button
          type="button"
          onClick={() => setIsLogModalOpen(true)}
          className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition cursor-pointer shadow-2xs"
        >
          + Log Time
        </button>
      </div>

      {/* Estimate & Progress Bar Card */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 p-3.5 space-y-3">
        {/* Estimate Setting */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-600 dark:text-gray-300 font-medium">Estimated:</span>
          {isEditingEstimate ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={estimateInput}
                onChange={(e) => {
                  setEstimateInput(e.target.value)
                  setEstimateError(null)
                }}
                placeholder="e.g. 4h, 1h 30m"
                className="w-24 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2 py-0.5 text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveEstimate}
                className="rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditingEstimate(false)}
                className="rounded bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 text-[11px] text-gray-600 dark:text-gray-300"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartEditEstimate}
              className="flex items-center gap-1 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
            >
              <span>{effectiveEstimate ? formatMinutes(effectiveEstimate) : 'Set estimate'}</span>
              <span className="text-[10px] text-gray-400">✏️</span>
            </button>
          )}
        </div>

        {estimateError && <p className="text-[11px] text-red-500 text-right">{estimateError}</p>}

        {/* Logged Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-gray-600 dark:text-gray-300">Logged:</span>
            <span
              className={
                progress.isOvertime
                  ? 'text-amber-600 dark:text-amber-400 font-bold'
                  : 'text-gray-800 dark:text-gray-200'
              }
            >
              {progress.labelText}
            </span>
          </div>

          {/* Progress Bar */}
          {effectiveEstimate && effectiveEstimate > 0 ? (
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
              <div
                className={`h-full rounded-full transition-all duration-300 ${progress.colorClass}`}
                style={{ width: `${progress.progressPercent}%` }}
              />
            </div>
          ) : null}

          {/* Overtime or Remaining Notice */}
          <div className="flex items-center justify-between text-[11px] text-gray-400">
            {progress.isOvertime ? (
              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                ⚠️ {formatMinutes(totalLogged - effectiveEstimate!)} over estimate
              </span>
            ) : progress.remainingMinutes !== null ? (
              <span>{formatMinutes(progress.remainingMinutes)} remaining</span>
            ) : (
              <span>No estimate configured</span>
            )}
            <span>
              {worklogs.length} log{worklogs.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Worklog History Thread */}
      <div className="space-y-2">
        <h5 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
          Work History
        </h5>

        {isLoading ? (
          <p className="text-xs text-gray-400 py-2">Loading worklogs...</p>
        ) : worklogs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-4 text-center text-xs text-gray-400">
            No work logged yet. Click &quot;+ Log Time&quot; to record your hours.
          </div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {worklogs.map((log) => {
              const canDelete =
                log.userId === currentUserId ||
                currentUserRole === 'OWNER' ||
                currentUserRole === 'ADMIN'

              return (
                <div
                  key={log.id}
                  className="group flex items-start justify-between rounded-lg border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/80 p-2.5 shadow-2xs hover:border-gray-200 dark:hover:border-gray-700 transition"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {/* User Initials Avatar */}
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                      {log.user.name.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {log.user.name}
                        </span>
                        <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.2 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                          {formatMinutes(log.durationMinutes)}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {formatDisplayDate(log.loggedAt)}
                        </span>
                      </div>

                      {log.description && (
                        <p className="mt-1 text-xs text-gray-600 dark:text-gray-300 break-words">
                          {log.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteWorklog(log.id)}
                      title="Delete worklog entry"
                      className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition text-xs p-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Log Time Modal */}
      <LogTimeModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        taskTitle={taskTitle}
        onSubmit={async (data) => {
          await logWork(data)
        }}
        isLoading={isLogging}
      />
    </div>
  )
}
