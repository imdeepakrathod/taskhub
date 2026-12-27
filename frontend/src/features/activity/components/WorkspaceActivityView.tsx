import { useMemo, useState } from 'react'
import { Clock, Search } from 'lucide-react'

import { useWorkspaceActivity } from '../hooks/useWorkspaceActivity'
import type { ActivityAction } from '../types'
import { ActivityFeedList } from './ActivityFeedList'

type WorkspaceActivityViewProps = {
  workspaceId: string
  onSelectProject?: (projectId: string, projectName: string) => void
  onSelectTask?: (projectId: string, taskId: string) => void
}

const ACTION_FILTERS: { value: ActivityAction | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All Events' },
  { value: 'TASK_CREATED', label: 'Created' },
  { value: 'TASK_STATUS_CHANGED', label: 'Status Changed' },
  { value: 'TASK_PRIORITY_CHANGED', label: 'Priority' },
  { value: 'TASK_ASSIGNEE_CHANGED', label: 'Assigned' },
  { value: 'COMMENT_CREATED', label: 'Comments' },
  { value: 'TASK_UPDATED', label: 'Updates (Logs / Checklists / Blockers)' },
]

export function WorkspaceActivityView({
  workspaceId,
  onSelectProject,
  onSelectTask,
}: WorkspaceActivityViewProps) {
  const { data: activities = [], isLoading, error } = useWorkspaceActivity(workspaceId)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProjectId, setSelectedProjectId] = useState('ALL')
  const [selectedAction, setSelectedAction] = useState<ActivityAction | 'ALL'>('ALL')

  const projectsList = useMemo(() => {
    const map = new Map<string, string>()
    for (const act of activities) {
      if (act.project) {
        map.set(act.project.id, act.project.name)
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [activities])

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return activities.filter((act) => {
      if (selectedProjectId !== 'ALL' && act.project?.id !== selectedProjectId) {
        return false
      }
      if (selectedAction !== 'ALL' && act.action !== selectedAction) {
        return false
      }
      if (q) {
        const actorMatch = act.actor.name.toLowerCase().includes(q)
        const taskTitle = String(act.metadata?.taskTitle ?? '').toLowerCase()
        const projName = act.project?.name.toLowerCase() ?? ''
        if (!actorMatch && !taskTitle.includes(q) && !projName.includes(q)) {
          return false
        }
      }
      return true
    })
  }, [activities, searchQuery, selectedProjectId, selectedAction])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Clock className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <span>Workspace Activity</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            Real-time audit log across all projects in this workspace
          </p>
        </div>

        <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-200">
          {filteredActivities.length} of {activities.length} events
        </span>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-2xs">
        <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
          <Search className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search actor, task, project..."
            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-3 py-2 text-xs text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-indigo-500 focus:outline-hidden"
          />
        </div>

        <select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="ALL">All Projects</option>
          {projectsList.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={selectedAction}
          onChange={(e) => setSelectedAction(e.target.value as ActivityAction | 'ALL')}
          className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          {ACTION_FILTERS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Feed Content */}
      {isLoading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 py-8">
          Loading workspace audit trail...
        </p>
      ) : error ? (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-600 dark:text-red-400">
          Failed to load workspace activity.
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-12 text-center text-xs text-gray-400 dark:text-gray-500">
          {activities.length === 0
            ? 'No activity recorded in this workspace yet.'
            : 'No activity matches your current filters.'}
        </div>
      ) : (
        <ActivityFeedList
          activities={filteredActivities}
          showProjectBadge
          groupByDate
          onSelectProject={onSelectProject}
          onSelectTask={onSelectTask}
        />
      )}
    </div>
  )
}
