import { useState, type ReactNode } from 'react'
import {
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Folder,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react'

import { formatActivityDateGroup, formatDisplayDate, getLocalDateKey } from '../../../lib/date'
import { formatTaskPriority, formatTaskStatus } from '../../tasks/utils/taskLabels'
import { formatMinutes } from '../../tasks/utils/timeTracking'
import type { ActivityAction, ActivityLog } from '../types'
import { groupConsecutiveActivities, type GroupedActivityItem } from '../utils/groupActivities'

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

function formatTooltipDateTime(dateStr: string): string {
  const dateLabel = formatDisplayDate(dateStr)
  const timeLabel = new Date(dateStr).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  return dateLabel ? `${dateLabel}, ${timeLabel}` : new Date(dateStr).toLocaleString()
}

const actionConfig: Record<ActivityAction, { label: string; icon: ReactNode; badgeClass: string }> =
  {
    TASK_CREATED: {
      label: 'Created',
      icon: <Plus className="h-3 w-3" />,
      badgeClass:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    },
    TASK_STATUS_CHANGED: {
      label: 'Moved',
      icon: <ArrowLeftRight className="h-3 w-3" />,
      badgeClass:
        'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    },
    TASK_PRIORITY_CHANGED: {
      label: 'Priority',
      icon: <ArrowUp className="h-3 w-3" />,
      badgeClass:
        'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    },
    TASK_ASSIGNEE_CHANGED: {
      label: 'Assigned',
      icon: <UserCheck className="h-3 w-3" />,
      badgeClass:
        'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    },
    TASK_DELETED: {
      label: 'Deleted',
      icon: <Trash2 className="h-3 w-3" />,
      badgeClass:
        'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    },
    COMMENT_CREATED: {
      label: 'Comment',
      icon: <MessageSquare className="h-3 w-3" />,
      badgeClass:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    },
    TASK_UPDATED: {
      label: 'Updated',
      icon: <Pencil className="h-3 w-3" />,
      badgeClass:
        'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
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
          <span className="font-medium text-emerald-700 dark:text-emerald-400">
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
          <span className="font-semibold text-rose-700 dark:text-rose-400">
            &quot;{String(metadata?.blockingTaskTitle ?? '')}&quot;
          </span>
        </span>
      )
    default:
      return <span>updated task {renderTaskTitle(title)}</span>
  }
}

function renderDescriptionText(activity: ActivityLog, overrideOldStatus?: string) {
  const { action, metadata } = activity
  const title = (metadata?.taskTitle as string) || 'a task'

  switch (action) {
    case 'TASK_CREATED':
      return <span>created task {renderTaskTitle(title)}</span>
    case 'TASK_STATUS_CHANGED': {
      const fromStatus = formatTaskStatus(overrideOldStatus ?? String(metadata?.oldStatus ?? ''))
      const toStatus = formatTaskStatus(String(metadata?.newStatus ?? ''))
      return (
        <span>
          moved {renderTaskTitle(title)} from{' '}
          <span className="font-medium text-gray-800 dark:text-gray-200">{fromStatus}</span> to{' '}
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">{toStatus}</span>
        </span>
      )
    }
    case 'TASK_PRIORITY_CHANGED':
      return (
        <span>
          changed priority of {renderTaskTitle(title)} to{' '}
          <span className="font-semibold text-orange-700 dark:text-orange-400">
            {formatTaskPriority(String(metadata?.newPriority ?? ''))}
          </span>
        </span>
      )
    case 'TASK_ASSIGNEE_CHANGED':
      return (
        <span>
          assigned {renderTaskTitle(title)} to{' '}
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {(metadata?.assigneeName as string) || 'someone'}
          </span>
        </span>
      )
    case 'TASK_DELETED':
      return <span>deleted task {renderTaskTitle(title)}</span>
    case 'COMMENT_CREATED':
      return <span>commented on {renderTaskTitle(title)}</span>
    case 'TASK_UPDATED':
    default:
      return renderUpdatedSubEvent(title, metadata)
  }
}

function getCommentPreview(activity: ActivityLog): string | null {
  if (activity.action !== 'COMMENT_CREATED') return null
  const preview = activity.metadata?.preview
  return typeof preview === 'string' && preview.length > 0 ? preview : null
}

type DateActivityBucket = {
  dateKey: string
  label: string
  groups: GroupedActivityItem[]
}

function groupActivitiesByDate(activities: ActivityLog[]): DateActivityBucket[] {
  const orderedKeys: string[] = []
  const buckets = new Map<string, { label: string; items: ActivityLog[] }>()

  for (const activity of activities) {
    const dateKey = getLocalDateKey(activity.createdAt)
    let bucket = buckets.get(dateKey)
    if (!bucket) {
      bucket = { label: formatActivityDateGroup(activity.createdAt), items: [] }
      buckets.set(dateKey, bucket)
      orderedKeys.push(dateKey)
    }
    bucket.items.push(activity)
  }

  return orderedKeys.map((dateKey) => {
    const bucket = buckets.get(dateKey)!
    return {
      dateKey,
      label: bucket.label,
      groups: groupConsecutiveActivities(bucket.items),
    }
  })
}

function ProjectTagButton({
  project,
  onSelect,
}: {
  project: { id: string; name: string }
  onSelect?: (projectId: string, projectName: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(project.id, project.name)}
      className="inline-flex items-center gap-1 rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 transition cursor-pointer max-w-[180px]"
    >
      <Folder className="h-3 w-3 shrink-0" />
      <span className="truncate">{project.name}</span>
    </button>
  )
}

function UpdatesGroupToggle({
  count,
  isExpanded,
  onToggle,
}: {
  count: number
  isExpanded: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 text-[13px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer whitespace-nowrap"
    >
      <span>{count} updates</span>
      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
    </button>
  )
}

function OpenTaskButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap ${className}`}
    >
      <span>Open task</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </button>
  )
}

function CommentPreviewBox({ preview }: { preview: string }) {
  return (
    <p className="mt-1.5 rounded-md bg-gray-50 dark:bg-gray-800/60 p-2.5 text-sm italic text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 break-words">
      &quot;{preview}&quot;
    </p>
  )
}

function ExpandedGroupItems({ items }: { items: ActivityLog[] }) {
  return (
    <div className="mt-2.5 space-y-1.5 border-t border-gray-100 dark:border-gray-800 pt-2.5">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-start justify-between gap-3 text-sm text-gray-600 dark:text-gray-300"
        >
          <div className="min-w-0 break-words">{renderDescriptionText(item)}</div>
          <span className="shrink-0 text-[13px] text-gray-500 dark:text-gray-400 whitespace-nowrap">
            {timeAgo(item.createdAt)}
          </span>
        </div>
      ))}
    </div>
  )
}

type ActivityFeedListProps = {
  activities: ActivityLog[]
  showProjectBadge?: boolean
  compact?: boolean
  groupByDate?: boolean
  fallbackProjectId?: string
  onSelectProject?: (projectId: string, projectName: string) => void
  onSelectTask?: (projectId: string, taskId: string) => void
}

export function ActivityFeedList({
  activities,
  showProjectBadge = false,
  compact = false,
  groupByDate = false,
  fallbackProjectId,
  onSelectProject,
  onSelectTask,
}: ActivityFeedListProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const getGroupDisplayMeta = (group: GroupedActivityItem) => {
    const activity = group.primary
    const oldest = group.items[group.items.length - 1]
    const config = actionConfig[activity.action] || actionConfig.TASK_UPDATED
    const resolvedProjectId = activity.project?.id ?? activity.projectId ?? fallbackProjectId
    const canOpenTask =
      Boolean(onSelectTask) &&
      Boolean(resolvedProjectId) &&
      activity.entityType === 'TASK' &&
      activity.action !== 'TASK_DELETED'
    const mergedOldStatus =
      group.count > 1 && activity.action === 'TASK_STATUS_CHANGED'
        ? (oldest.metadata?.oldStatus as string | undefined)
        : undefined
    const commentPreview = getCommentPreview(activity)

    return {
      activity,
      config,
      resolvedProjectId,
      canOpenTask,
      isExpanded: Boolean(expandedGroups[group.key]),
      mergedOldStatus,
      commentPreview,
    }
  }

  if (groupByDate) {
    const dateBuckets = groupActivitiesByDate(activities)

    return (
      <div className="space-y-5">
        {dateBuckets.map((bucket) => (
          <section key={bucket.dateKey} className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                {bucket.label}
              </h3>
              <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                {bucket.groups.length}
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xs divide-y divide-gray-100 dark:divide-gray-800">
              {bucket.groups.map((group) => {
                const {
                  activity,
                  config,
                  resolvedProjectId,
                  canOpenTask,
                  isExpanded,
                  mergedOldStatus,
                  commentPreview,
                } = getGroupDisplayMeta(group)

                const hasInlineExtras =
                  Boolean(showProjectBadge && activity.project) ||
                  group.count > 1 ||
                  Boolean(canOpenTask && resolvedProjectId)

                return (
                  <div
                    key={group.key}
                    className="px-4 py-3 hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${config.badgeClass}`}
                        >
                          {config.icon}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed break-words min-w-0">
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              {activity.actor.name}
                            </span>{' '}
                            {renderDescriptionText(activity, mergedOldStatus)}
                            {hasInlineExtras && (
                              <span className="inline-flex flex-wrap items-center gap-2 ml-2 align-baseline">
                                {showProjectBadge && activity.project && (
                                  <ProjectTagButton
                                    project={activity.project}
                                    onSelect={onSelectProject}
                                  />
                                )}
                                {group.count > 1 && (
                                  <UpdatesGroupToggle
                                    count={group.count}
                                    isExpanded={isExpanded}
                                    onToggle={() => toggleGroup(group.key)}
                                  />
                                )}
                                {canOpenTask && resolvedProjectId && (
                                  <OpenTaskButton
                                    onClick={() =>
                                      onSelectTask?.(resolvedProjectId, activity.entityId)
                                    }
                                  />
                                )}
                              </span>
                            )}
                          </div>

                          {commentPreview && <CommentPreviewBox preview={commentPreview} />}
                          {group.count > 1 && isExpanded && (
                            <ExpandedGroupItems items={group.items} />
                          )}
                        </div>
                      </div>

                      <span
                        title={formatTooltipDateTime(activity.createdAt)}
                        className="shrink-0 pt-0.5 text-[13px] text-gray-600 dark:text-gray-300 whitespace-nowrap"
                      >
                        {timeAgo(activity.createdAt)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    )
  }

  const groups = groupConsecutiveActivities(activities)

  return (
    <div
      className={`relative pl-6 ${compact ? 'space-y-3.5' : 'space-y-5'} before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200 dark:before:bg-gray-800`}
    >
      {groups.map((group) => {
        const {
          activity,
          config,
          resolvedProjectId,
          canOpenTask,
          isExpanded,
          mergedOldStatus,
          commentPreview,
        } = getGroupDisplayMeta(group)

        return (
          <div key={group.key} className="relative flex items-start gap-3">
            {/* Timeline node icon */}
            <div
              className={`absolute -left-6 mt-1 flex h-5 w-5 items-center justify-center rounded-full border shadow-2xs ${config.badgeClass}`}
            >
              {config.icon}
            </div>

            {/* Actor Avatar */}
            {!compact && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                {getInitials(activity.actor.name)}
              </div>
            )}

            {/* Content Card */}
            <div
              className={`flex-1 min-w-0 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 ${compact ? 'p-3' : 'p-4'} shadow-2xs`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 break-words">
                    {activity.actor.name}
                  </span>
                  {showProjectBadge && activity.project && (
                    <ProjectTagButton project={activity.project} onSelect={onSelectProject} />
                  )}
                  {group.count > 1 && (
                    <UpdatesGroupToggle
                      count={group.count}
                      isExpanded={isExpanded}
                      onToggle={() => toggleGroup(group.key)}
                    />
                  )}
                </div>

                <span
                  title={formatTooltipDateTime(activity.createdAt)}
                  className="shrink-0 text-[13px] text-gray-600 dark:text-gray-300 whitespace-nowrap"
                >
                  {timeAgo(activity.createdAt)}
                </span>
              </div>

              <div className="mt-1.5 text-sm text-gray-700 dark:text-gray-300 leading-relaxed break-words min-w-0">
                {renderDescriptionText(activity, mergedOldStatus)}
                {canOpenTask && resolvedProjectId && (
                  <OpenTaskButton
                    className="ml-2 align-baseline"
                    onClick={() => onSelectTask?.(resolvedProjectId, activity.entityId)}
                  />
                )}
              </div>

              {commentPreview && <CommentPreviewBox preview={commentPreview} />}
              {group.count > 1 && isExpanded && <ExpandedGroupItems items={group.items} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}
