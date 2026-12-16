import { ActivityFeedList } from '../../activity'
import { formatMinutes } from '../../tasks/utils/timeTracking'
import { useWorkspaceOverview } from '../hooks/useWorkspaceOverview'

type WorkspaceOverviewViewProps = {
  workspaceId: string
  workspaceName: string
  onOpenProject: (projectId: string, projectName: string) => void
  onSelectTask?: (projectId: string, taskId: string) => void
  onOpenCreateProject: () => void
  onNavigateView: (view: 'projects' | 'my-tasks' | 'activity' | 'team') => void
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

  if (isLoading) {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400 py-8">
        Loading overview for {workspaceName}...
      </p>
    )
  }

  if (error || !overview) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-600 dark:text-red-400">
        Failed to load workspace overview.
      </div>
    )
  }

  const { summary, projectsHealth, recentActivities } = overview

  return (
    <div className="space-y-6">
      {/* Executive Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span>🏠</span>
            <span>{workspaceName} Overview</span>
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Workspace health, active blockers, time tracked, and recent execution activity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateView('my-tasks')}
            className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition cursor-pointer shadow-2xs"
          >
            🎯 My Tasks
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('team')}
            className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition cursor-pointer shadow-2xs"
          >
            👥 {summary.totalMembers} {summary.totalMembers === 1 ? 'Member' : 'Members'}
          </button>
          <button
            type="button"
            onClick={onOpenCreateProject}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shadow-xs"
          >
            + New Project
          </button>
        </div>
      </div>

      {/* 4 Workspace KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Completion & Task Volume */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Workspace Progress
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
              {summary.completionPercentage}%
            </span>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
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

        {/* Overdue Alerts */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Overdue Tasks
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
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {summary.overdueTasks > 0
              ? 'Past due deadline across projects'
              : 'All deadlines on track'}
          </p>
        </div>

        {/* Active Dependency Blockers */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Blocked Tasks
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
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {summary.blockedTasks > 0
              ? 'Waiting on unresolved prerequisites'
              : 'Zero dependency bottlenecks'}
          </p>
        </div>

        {/* Time Logged */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Total Time Logged
          </div>
          <div className="mt-2 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {formatMinutes(summary.totalLoggedMinutes)}
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {summary.totalEstimatedMinutes > 0
              ? `of ${formatMinutes(summary.totalEstimatedMinutes)} estimated`
              : `Across ${summary.totalProjects} project${summary.totalProjects === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>

      {/* Main Split Grid: Projects Health Matrix + Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Projects Health Matrix */}
        <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <span>📁</span>
              <span>Projects Health ({projectsHealth.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateView('projects')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              View all projects →
            </button>
          </div>

          {projectsHealth.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                No projects yet in {workspaceName}
              </p>
              <p className="text-xs text-gray-400">
                Create your first project to track tasks, dependencies, and team velocity.
              </p>
              <button
                type="button"
                onClick={onOpenCreateProject}
                className="mt-2 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                + Create First Project
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {projectsHealth.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.id, proj.name)}
                  className="group rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 p-4 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-white dark:hover:bg-gray-800/80 transition cursor-pointer space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                        # {proj.name}
                      </h4>
                      {proj.description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-md">
                          {proj.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {proj.overdueTasks > 0 && (
                        <span className="rounded bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 dark:text-red-300">
                          🔴 {proj.overdueTasks} overdue
                        </span>
                      )}
                      {proj.blockedTasks > 0 && (
                        <span className="rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                          ⛔ {proj.blockedTasks} blocked
                        </span>
                      )}
                      <span className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                        {proj.openTasks} open / {proj.totalTasks} total
                      </span>
                    </div>
                  </div>

                  {/* Completion Progress Bar */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          proj.completionPercentage === 100 && proj.totalTasks > 0
                            ? 'bg-emerald-500'
                            : 'bg-indigo-600 dark:bg-indigo-500'
                        }`}
                        style={{ width: `${proj.completionPercentage}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 w-9 text-right">
                      {proj.completionPercentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Recent Activity Snapshot */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <span>🕒</span>
              <span>Recent Activity</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateView('activity')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              View all →
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-xs text-gray-400 dark:text-gray-500">
              No recent activity yet.
            </div>
          ) : (
            <ActivityFeedList
              activities={recentActivities.slice(0, 6)}
              showProjectBadge
              compact
              onSelectProject={(projId, projName) => onOpenProject(projId, projName)}
              onSelectTask={onSelectTask}
            />
          )}
        </div>
      </div>
    </div>
  )
}
