import { formatMinutes } from '../../tasks/utils/timeTracking'
import type { ActivityAction, ActivityLog } from '../types'

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`

  return `${Math.floor(seconds / 86400)}d ago`
}

const actionConfig: Record<ActivityAction, { label: string; icon: string; badgeClass: string }> = {
  TASK_CREATED: {
    label: 'Created',
    icon: '+',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  TASK_STATUS_CHANGED: {
    label: 'Moved',
    icon: '⇄',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  },
  TASK_PRIORITY_CHANGED: {
    label: 'Priority',
    icon: '▲',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
  },
  TASK_ASSIGNEE_CHANGED: {
    label: 'Assigned',
    icon: '👤',
    badgeClass:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  },
  TASK_DELETED: {
    label: 'Deleted',
    icon: '✕',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  },
  COMMENT_CREATED: {
    label: 'Comment',
    icon: '💬',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  TASK_UPDATED: {
    label: 'Updated',
    icon: '✎',
    badgeClass:
      'bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
  },
}

function renderTaskTitle(title: string) {
  return <span className="font-semibold text-gray-900 dark:text-gray-100">&quot;{title}&quot;</span>
}

function renderUpdatedSubEvent(title: string, metadata: Record<string, unknown> | null) {
  const eventType = metadata?.type as string | undefined

  switch (eventType) {
    case 'WORKLOG_ADDED': {
      const mins = Number(metadata?.durationMinutes ?? 0)
      return (
        <span>
          logged{' '}
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {formatMinutes(mins)}
          </span>{' '}
          on {renderTaskTitle(title)}
        </span>
      )
    }
    case 'SUBTASK_CREATED':
      return (
        <span>
          added checklist item{' '}
          <span className="font-medium text-gray-800 dark:text-gray-200">
            &quot;{String(metadata?.subtaskTitle ?? '')}&quot;
          </span>{' '}
          to {renderTaskTitle(title)}
        </span>
      )
    case 'SUBTASK_COMPLETED':
      return (
        <span>
          completed checklist item{' '}
          <span className="font-medium text-emerald-600 dark:text-emerald-400">
            &quot;{String(metadata?.subtaskTitle ?? '')}&quot;
          </span>{' '}
          on {renderTaskTitle(title)}
        </span>
      )
    case 'SUBTASK_REOPENED':
      return (
        <span>
          reopened checklist item{' '}
          <span className="font-medium text-gray-800 dark:text-gray-200">
            &quot;{String(metadata?.subtaskTitle ?? '')}&quot;
          </span>{' '}
          on {renderTaskTitle(title)}
        </span>
      )
    case 'DEPENDENCY_ADDED':
      return (
        <span>
          marked {renderTaskTitle(title)} as blocked by{' '}
          <span className="font-semibold text-rose-600 dark:text-rose-400">
            &quot;{String(metadata?.blockingTaskTitle ?? '')}&quot;
          </span>
        </span>
      )
    default:
      return <span>updated task {renderTaskTitle(title)}</span>
  }
}

function renderDescription(activity: ActivityLog) {
  const { action, metadata } = activity
  const title = (metadata?.taskTitle as string) || 'a task'

  switch (action) {
    case 'TASK_CREATED':
      return <span>created task {renderTaskTitle(title)}</span>
    case 'TASK_STATUS_CHANGED':
      return (
        <span>
          moved {renderTaskTitle(title)} from{' '}
          <span className="font-medium text-gray-600 dark:text-gray-400">
            {metadata?.oldStatus as string}
          </span>{' '}
          to{' '}
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {metadata?.newStatus as string}
          </span>
        </span>
      )
    case 'TASK_PRIORITY_CHANGED':
      return (
        <span>
          changed priority of {renderTaskTitle(title)} to{' '}
          <span className="font-semibold text-orange-600 dark:text-orange-400">
            {metadata?.newPriority as string}
          </span>
        </span>
      )
    case 'TASK_ASSIGNEE_CHANGED':
      return (
        <span>
          assigned {renderTaskTitle(title)} to{' '}
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {metadata?.assigneeName as string}
          </span>
        </span>
      )
    case 'TASK_DELETED':
      return <span>deleted task {renderTaskTitle(title)}</span>
    case 'COMMENT_CREATED':
      return (
        <div className="space-y-1">
          <span>commented on {renderTaskTitle(title)}</span>
          {Boolean(metadata?.preview) && (
            <p className="rounded bg-gray-50 dark:bg-gray-800/60 p-2 text-xs italic text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-gray-800">
              &quot;{metadata?.preview as string}&quot;
            </p>
          )}
        </div>
      )
    case 'TASK_UPDATED':
    default:
      return renderUpdatedSubEvent(title, metadata)
  }
}

type ActivityFeedListProps = {
  activities: ActivityLog[]
  showProjectBadge?: boolean
  compact?: boolean
  fallbackProjectId?: string
  onSelectProject?: (projectId: string, projectName: string) => void
  onSelectTask?: (projectId: string, taskId: string) => void
}

export function ActivityFeedList({
  activities,
  showProjectBadge = false,
  compact = false,
  fallbackProjectId,
  onSelectProject,
  onSelectTask,
}: ActivityFeedListProps) {
  return (
    <div
      className={`relative pl-6 ${compact ? 'space-y-4' : 'space-y-6'} before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-100 dark:before:bg-gray-800`}
    >
      {activities.map((activity) => {
        const config = actionConfig[activity.action] || actionConfig.TASK_UPDATED
        const resolvedProjectId = activity.project?.id ?? activity.projectId ?? fallbackProjectId
        const canOpenTask =
          Boolean(onSelectTask) &&
          Boolean(resolvedProjectId) &&
          activity.entityType === 'TASK' &&
          activity.action !== 'TASK_DELETED'

        return (
          <div key={activity.id} className="relative flex items-start gap-3">
            {/* Timeline node icon */}
            <div
              className={`absolute -left-6 mt-1 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold shadow-2xs ${config.badgeClass}`}
            >
              {config.icon}
            </div>

            {/* Actor Avatar */}
            {!compact && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                {getInitials(activity.actor.name)}
              </div>
            )}

            {/* Content Card */}
            <div
              className={`flex-1 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 ${compact ? 'p-2.5' : 'p-3.5'} shadow-2xs`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {activity.actor.name}
                  </span>
                  {showProjectBadge && activity.project && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectProject?.(activity.project!.id, activity.project!.name)
                      }
                      className="rounded bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer truncate max-w-[140px]"
                    >
                      📁 {activity.project.name}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {canOpenTask && resolvedProjectId && (
                    <button
                      type="button"
                      onClick={() => onSelectTask?.(resolvedProjectId, activity.entityId)}
                      className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Open task ↗
                    </button>
                  )}
                  <span
                    title={new Date(activity.createdAt).toLocaleString()}
                    className="text-[10px] text-gray-400 dark:text-gray-500"
                  >
                    {timeAgo(activity.createdAt)}
                  </span>
                </div>
              </div>

              <div className="mt-1 text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                {renderDescription(activity)}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
