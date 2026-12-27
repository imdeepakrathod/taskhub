import { useProjectActivity } from '../hooks/useProjectActivity'
import { ActivityFeedList } from './ActivityFeedList'

type ActivityTimelineProps = {
  projectId: string
  projectName: string
  onSelectTask?: (taskId: string) => void
}

export function ActivityTimeline({ projectId, projectName, onSelectTask }: ActivityTimelineProps) {
  const { data: activities = [], isLoading, error } = useProjectActivity(projectId)

  if (isLoading) {
    return <p className="text-sm text-gray-500 dark:text-gray-400 py-8">Loading activity feed...</p>
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-600 dark:text-red-400">
        Failed to load activity logs.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Audit Trail</h3>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
            History of events in {projectName}
          </p>
        </div>
        <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-200">
          {activities.length} events
        </span>
      </div>

      {activities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-12 text-center text-xs text-gray-400 dark:text-gray-500">
          No activity recorded yet for this project.
        </div>
      ) : (
        <ActivityFeedList
          activities={activities}
          groupByDate
          fallbackProjectId={projectId}
          onSelectTask={onSelectTask ? (_, taskId) => onSelectTask(taskId) : undefined}
        />
      )}
    </div>
  )
}
