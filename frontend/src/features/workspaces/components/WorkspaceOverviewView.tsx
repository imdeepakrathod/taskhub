import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Folder,
  FolderKanban,
  Hash,
  Home,
  Plus,
  ShieldAlert,
  Target,
  Users,
  X,
} from 'lucide-react'

import { ActivityFeedList } from '../../activity'
import {
  ProjectCompletionBar,
  ProjectHealthBadges,
} from '../../projects/components/ProjectHealthMetrics'
import { formatDueDate } from '../../tasks/utils/dateUtils'
import { formatTaskStatus } from '../../tasks/utils/taskLabels'
import { formatMinutes } from '../../tasks/utils/timeTracking'
import { useWorkspaceOverview } from '../hooks/useWorkspaceOverview'
import type { AttentionTaskItem } from '../types'

type WorkspaceOverviewViewProps = {
  workspaceId: string
  workspaceName: string
  onOpenProject: (projectId: string, projectName: string) => void
  onSelectTask?: (projectId: string, taskId: string) => void
  onOpenCreateProject: () => void
  onNavigateView: (view: 'projects' | 'my-tasks' | 'activity' | 'team') => void
}

type AttentionListFilter = 'overdue' | 'blocked'

type AttentionTaskRowProps = {
  item: AttentionTaskItem
  onSelect: () => void
}

function AttentionTaskRow({ item, onSelect }: AttentionTaskRowProps) {
  const dueInfo = item.dueDate ? formatDueDate(item.dueDate) : null

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800/60 transition cursor-pointer group"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
            {item.title}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
          <span className="inline-flex items-center gap-1 font-medium">
            <Folder className="h-3 w-3" />
            <span>{item.project.name}</span>
          </span>
          <span>·</span>
          <span>{formatTaskStatus(item.status)}</span>
          {item.assignee && (
            <>
              <span>·</span>
              <span>{item.assignee.name}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {item.isOverdue && dueInfo && (
          <span className="inline-flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300">
            <Clock className="h-3 w-3" />
            <span>{dueInfo.text}</span>
          </span>
        )}
        {item.blockerCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <ShieldAlert className="h-3 w-3" />
            <span>Blocked ({item.blockerCount})</span>
          </span>
        )}
      </div>
    </button>
  )
}

export function WorkspaceOverviewView({
  workspaceId,
  workspaceName,
  onOpenProject,
  onSelectTask,
  onOpenCreateProject,
  onNavigateView,
}: WorkspaceOverviewViewProps) {
  const { data: overview, isLoading, error } = useWorkspaceOverview(workspaceId)
  const [activeAttentionModal, setActiveAttentionModal] = useState<AttentionListFilter | null>(null)
  const [showAllInlineAttention, setShowAllInlineAttention] = useState(false)

  useEffect(() => {
    if (!activeAttentionModal) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveAttentionModal(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeAttentionModal])

  if (isLoading) {
    return (
      <p className="text-sm text-gray-600 dark:text-gray-300 py-8">
        Loading overview for {workspaceName}...
      </p>
    )
  }

  if (error || !overview) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
        Failed to load workspace overview.
      </div>
    )
  }

  const { summary, projectsHealth, needsAttention = [], recentActivities } = overview
  const visibleInlineAttention = showAllInlineAttention
    ? needsAttention
    : needsAttention.slice(0, 8)
  const modalTasks =
    activeAttentionModal === 'overdue'
      ? needsAttention.filter((item) => item.isOverdue)
      : activeAttentionModal === 'blocked'
        ? needsAttention.filter((item) => item.blockerCount > 0)
        : []

  return (
    <div className="space-y-6">
      {/* Executive Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Home className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <span>{workspaceName} Overview</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            Workspace health, active blockers, time tracked, and recent execution activity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateView('my-tasks')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition cursor-pointer shadow-2xs"
          >
            <Target className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>My Tasks</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('team')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition cursor-pointer shadow-2xs"
          >
            <Users className="h-3.5 w-3.5 text-gray-600 dark:text-gray-300" />
            <span>
              {summary.totalMembers} {summary.totalMembers === 1 ? 'Member' : 'Members'}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenCreateProject}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* 4 Workspace KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Completion & Task Volume */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            Workspace Progress
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
              {summary.completionPercentage}%
            </span>
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
              ({summary.completedTasks}/{summary.totalTasks} done)
            </span>
          </div>
          <div className="mt-3.5 h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${summary.completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Overdue Alerts (Interactive) */}
        <button
          type="button"
          onClick={() => setActiveAttentionModal('overdue')}
          className="group text-left rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs hover:border-red-300 dark:hover:border-red-700 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
              Overdue Tasks
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition shrink-0" />
          </div>
          <div
            className={`mt-2 text-3xl font-extrabold ${
              summary.overdueTasks > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {summary.overdueTasks}
          </div>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            {summary.overdueTasks > 0
              ? 'Past due deadline across projects'
              : 'All deadlines on track'}
          </p>
        </button>

        {/* Active Dependency Blockers (Interactive) */}
        <button
          type="button"
          onClick={() => setActiveAttentionModal('blocked')}
          className="group text-left rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs hover:border-rose-300 dark:hover:border-rose-700 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
              Blocked Tasks
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition shrink-0" />
          </div>
          <div
            className={`mt-2 text-3xl font-extrabold ${
              summary.blockedTasks > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-gray-900 dark:text-gray-100'
            }`}
          >
            {summary.blockedTasks}
          </div>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            {summary.blockedTasks > 0
              ? 'Waiting on unresolved prerequisites'
              : 'Zero dependency bottlenecks'}
          </p>
        </button>

        {/* Time Logged */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            Total Time Logged
          </div>
          <div className="mt-2 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {formatMinutes(summary.totalLoggedMinutes)}
          </div>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            {summary.totalEstimatedMinutes > 0
              ? `of ${formatMinutes(summary.totalEstimatedMinutes)} estimated`
              : `Across ${summary.totalProjects} project${summary.totalProjects === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Needs Attention + Projects Health Matrix */}
        <div className="lg:col-span-7 space-y-6">
          {/* Needs Attention (Overdue & Blocked Tasks) */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Needs attention ({needsAttention.length})</span>
              </h3>
              <div className="flex items-center gap-3">
                {needsAttention.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllInlineAttention((prev) => !prev)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    {showAllInlineAttention ? 'Show top 8' : `Show all (${needsAttention.length})`}
                  </button>
                )}
                <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                  Overdue &amp; blocked items
                </span>
              </div>
            </div>

            {needsAttention.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-5 text-xs font-medium text-gray-700 dark:text-gray-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Nothing overdue or blocked right now. Your workspace is on track.</span>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                {visibleInlineAttention.map((item) => (
                  <AttentionTaskRow
                    key={item.id}
                    item={item}
                    onSelect={() => onSelectTask?.(item.project.id, item.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Projects Health Matrix */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>Projects Health ({projectsHealth.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigateView('projects')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <span>View all projects</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {projectsHealth.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  No projects yet in {workspaceName}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Create your first project to track tasks, dependencies, and team velocity.
                </p>
                <button
                  type="button"
                  onClick={onOpenCreateProject}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create First Project</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {projectsHealth.map((proj) => (
                  <div
                    key={proj.id}
                    onClick={() => onOpenProject(proj.id, proj.name)}
                    className="group rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-white dark:hover:bg-gray-800/80 transition cursor-pointer space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                          <Hash className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                          <span>{proj.name}</span>
                        </h4>
                        {proj.description && (
                          <p className="text-xs text-gray-600 dark:text-gray-300 truncate max-w-md mt-0.5">
                            {proj.description}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
                        <ProjectHealthBadges
                          openTasks={proj.openTasks}
                          totalTasks={proj.totalTasks}
                          overdueTasks={proj.overdueTasks}
                          blockedTasks={proj.blockedTasks}
                        />
                      </div>
                    </div>

                    <ProjectCompletionBar
                      completionPercentage={proj.completionPercentage}
                      totalTasks={proj.totalTasks}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Recent Activity Snapshot */}
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>Recent Activity</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigateView('activity')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {recentActivities.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-xs text-gray-600 dark:text-gray-300">
                No recent activity yet.
              </div>
            ) : (
              <ActivityFeedList
                activities={recentActivities}
                showProjectBadge
                compact
                onSelectProject={(projId, projName) => onOpenProject(projId, projName)}
                onSelectTask={onSelectTask}
              />
            )}
          </section>
        </div>
      </div>

      {/* Filtered Task List Drawer for Overdue / Blocked Stat Cards */}
      {activeAttentionModal && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]"
          onClick={() => setActiveAttentionModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="attention-drawer-title"
            className="flex h-full w-full max-w-lg flex-col border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 dark:border-gray-800 px-5 py-4">
              <div className="min-w-0">
                <h3
                  id="attention-drawer-title"
                  className="text-base font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2"
                >
                  {activeAttentionModal === 'overdue' ? (
                    <Clock className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span>
                    {activeAttentionModal === 'overdue'
                      ? `Overdue Tasks (${modalTasks.length})`
                      : `Blocked Tasks (${modalTasks.length})`}
                  </span>
                </h3>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
                  {activeAttentionModal === 'overdue'
                    ? 'Open a task to adjust its deadline or update progress.'
                    : 'Open a task to view or resolve blocking dependencies.'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close task list"
                onClick={() => setActiveAttentionModal(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {modalTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mb-2" />
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {activeAttentionModal === 'overdue'
                      ? 'No overdue tasks right now.'
                      : 'No blocked tasks right now.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                  {modalTasks.map((item) => (
                    <AttentionTaskRow
                      key={item.id}
                      item={item}
                      onSelect={() => {
                        setActiveAttentionModal(null)
                        onSelectTask?.(item.project.id, item.id)
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
