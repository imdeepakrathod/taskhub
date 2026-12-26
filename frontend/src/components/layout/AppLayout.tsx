import { Suspense, lazy, useEffect, useState } from 'react'

import { useAuth } from '../../features/auth/hooks/useAuth'
import { NotificationBell } from '../../features/notifications'
import type { Project } from '../../features/projects/types'
import { SearchModal } from '../../features/search'
import type { SearchTaskResult } from '../../features/search/types'
import { CreateWorkspaceModal } from '../../features/workspaces/components/CreateWorkspaceModal'
import type { Workspace } from '../../features/workspaces/types'
import { ThemeToggle } from '../common/ThemeToggle'

const AccountSecurityPanel = lazy(() =>
  import('../../features/auth/components/AccountSecurityPanel').then((m) => ({
    default: m.AccountSecurityPanel,
  })),
)

export type AppView =
  'overview' | 'projects' | 'team' | 'my-tasks' | 'labels' | 'activity' | 'settings'

const VIEW_LABELS: Record<Exclude<AppView, 'projects'>, string> = {
  overview: 'Overview',
  team: 'Team',
  'my-tasks': 'My Tasks',
  labels: 'Labels',
  activity: 'Activity',
  settings: 'Settings',
}

function getUserInitials(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

type AppLayoutProps = {
  workspaces: Workspace[]
  activeWorkspace: Workspace | null
  activeView: AppView
  projects?: Project[]
  activeProject?: Project | null
  onSelectWorkspace: (workspaceId: string) => void
  onNavigate: (view: AppView) => void
  onSelectProject?: (project: Project) => void
  onSelectTask?: (task: SearchTaskResult) => void
  onOpenCreateProject?: () => void
  onOpenProfileSettings?: () => void
  children: React.ReactNode
}

export function AppLayout({
  workspaces,
  activeWorkspace,
  activeView,
  projects,
  activeProject,
  onSelectWorkspace,
  onNavigate,
  onSelectProject,
  onSelectTask,
  onOpenCreateProject,
  onOpenProfileSettings,
  children,
}: AppLayoutProps) {
  const { user, logout } = useAuth()
  const [showCreateWs, setShowCreateWs] = useState(false)
  const [showWsMenu, setShowWsMenu] = useState(false)
  const [showAccountModal, setShowAccountModal] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [projectsExpanded, setProjectsExpanded] = useState(true)

  // Global Shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (activeWorkspace) {
          setShowSearch((prev) => !prev)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeWorkspace])

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* ── Left Sidebar ─────────────────────────────────────── */}
      <aside className="w-64 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col justify-between shrink-0 transition-colors">
        <div>
          {/* Logo / Brand */}
          <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shadow-xs">
              T
            </div>
            <span className="font-bold tracking-tight text-gray-900 dark:text-gray-100 text-base">
              TaskHub
            </span>
          </div>

          {/* Workspace Switcher */}
          <div className="p-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowWsMenu(!showWsMenu)}
                className="flex w-full items-center justify-between rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 p-2.5 text-left hover:bg-gray-100/80 dark:hover:bg-gray-800 transition cursor-pointer"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs text-gray-400 dark:text-gray-500 font-medium uppercase tracking-wider">
                    Workspace
                  </div>
                  <div className="truncate font-semibold text-sm text-gray-800 dark:text-gray-200">
                    {activeWorkspace ? activeWorkspace.name : 'Select workspace'}
                  </div>
                </div>
                <span className="text-gray-400 dark:text-gray-500 text-xs">▼</span>
              </button>

              {/* Workspace Dropdown */}
              {showWsMenu && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-1.5 shadow-lg">
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    {workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          onSelectWorkspace(ws.id)
                          setShowWsMenu(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                          activeWorkspace?.id === ws.id
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 font-semibold text-indigo-700 dark:text-indigo-400'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        <span className="truncate">{ws.name}</span>
                        {activeWorkspace?.id === ws.id && (
                          <span className="text-indigo-600 dark:text-indigo-400">✓</span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-gray-100 dark:border-gray-800 pt-1.5 mt-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowWsMenu(false)
                        setShowCreateWs(true)
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                    >
                      <span>+</span>
                      <span>New workspace</span>
                    </button>

                    {activeWorkspace && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowWsMenu(false)
                          onNavigate('settings')
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                      >
                        <span>⚙</span>
                        <span>Workspace settings</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 py-2 space-y-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'overview'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>🏠</span>
              <span>Overview</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'projects' && !activeProject
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>📁</span>
              <span>All Projects</span>
            </button>

            {/* 🎯 My Tasks Link */}
            <button
              type="button"
              onClick={() => onNavigate('my-tasks')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'my-tasks'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>🎯</span>
              <span>My Tasks</span>
            </button>

            {/* 🏷️ Labels Manager Link */}
            <button
              type="button"
              onClick={() => onNavigate('labels')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'labels'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>🏷️</span>
              <span>Labels</span>
            </button>

            {/* 🕒 Workspace Activity Link */}
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'activity'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>🕒</span>
              <span>Activity</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('team')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'team'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>👥</span>
              <span>Team</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                activeView === 'settings'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span>⚙️</span>
              <span>Settings</span>
            </button>
          </nav>

          {/* ── Polished Projects Tree (Linear/Notion Style) ────── */}
          {activeWorkspace && projects && projects.length > 0 && (
            <div className="mt-4 px-3">
              {/* Subtle Divider */}
              <div className="mb-3 border-t border-gray-100 dark:border-gray-800" />

              {/* Section Header */}
              <div className="group flex items-center justify-between px-2 py-1 mb-1 text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                <button
                  type="button"
                  onClick={() => setProjectsExpanded(!projectsExpanded)}
                  className="flex items-center gap-1.5 hover:text-gray-700 dark:hover:text-gray-300 transition cursor-pointer"
                >
                  <span className="text-[10px] transition-transform duration-200">
                    {projectsExpanded ? '▼' : '▶'}
                  </span>
                  <span>Projects</span>
                  <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-1.5 py-0.2 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                    {projects.length}
                  </span>
                </button>
                {onOpenCreateProject && (
                  <button
                    type="button"
                    onClick={onOpenCreateProject}
                    title="New project"
                    className="flex h-5 w-5 items-center justify-center rounded hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition cursor-pointer font-bold"
                  >
                    +
                  </button>
                )}
              </div>

              {/* Projects List */}
              {projectsExpanded && (
                <div className="space-y-0.5 max-h-56 overflow-y-auto pl-1 pr-1">
                  {projects.map((proj) => {
                    const isActive = activeProject?.id === proj.id && activeView === 'projects'
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => onSelectProject?.(proj)}
                        className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-800/60 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Modern Hash/Dot Icon */}
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                              isActive
                                ? 'bg-indigo-200 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-200'
                                : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-600'
                            }`}
                          >
                            #
                          </span>
                          <span className="truncate">{proj.name}</span>
                        </div>

                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile & Logout (Bottom) */}
        <div className="border-t border-gray-100 dark:border-gray-800 p-3">
          <div className="flex items-center justify-between gap-2 rounded-lg p-1.5 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition">
            <button
              type="button"
              onClick={() => {
                if (activeWorkspace && onOpenProfileSettings) {
                  onOpenProfileSettings()
                } else {
                  setShowAccountModal(true)
                }
              }}
              title="Profile & security settings"
              className="flex flex-1 items-center gap-2.5 min-w-0 rounded-md p-1 text-left cursor-pointer group"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                {getUserInitials(user?.name ?? user?.email ?? 'U')}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-gray-800 dark:text-gray-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                  {user?.name}
                </div>
                <div className="truncate text-[11px] text-gray-400 dark:text-gray-500">
                  {user?.email}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              title="Log out"
              className="shrink-0 rounded-md border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content Area ─────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        {/* Top Navbar */}
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md px-8 transition-colors">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <span>Workspaces</span>
            <span>/</span>
            {activeWorkspace ? (
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="font-semibold text-gray-900 dark:text-gray-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
              >
                {activeWorkspace.name}
              </button>
            ) : (
              <span className="font-semibold text-gray-900 dark:text-gray-100">Dashboard</span>
            )}
            {activeView === 'projects' ? (
              activeProject ? (
                <>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                  >
                    Projects
                  </button>
                  <span>/</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {activeProject.name}
                  </span>
                </>
              ) : (
                <>
                  <span>/</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">Projects</span>
                </>
              )
            ) : (
              activeWorkspace && (
                <>
                  <span>/</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {VIEW_LABELS[activeView]}
                  </span>
                </>
              )
            )}
          </div>

          <div className="flex items-center gap-3">
            {activeWorkspace && (
              <>
                <button
                  type="button"
                  onClick={() => setShowSearch(true)}
                  className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800 px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-100/80 dark:hover:bg-gray-700 transition"
                >
                  <span className="flex items-center gap-1.5">
                    <span>🔍</span>
                    <span className="font-medium">Quick search...</span>
                  </span>
                  <kbd className="rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-1.5 py-0.5 text-[10px] font-semibold text-gray-500 dark:text-gray-300 shadow-2xs">
                    Ctrl K
                  </kbd>
                </button>

                <NotificationBell workspaceId={activeWorkspace.id} />
              </>
            )}

            {/* 🌗 Dark / Light Mode Toggle */}
            <ThemeToggle />
          </div>
        </header>

        {/* Page Content */}
        <div className="p-8 max-w-6xl mx-auto">{children}</div>
      </main>

      {/* Modals */}
      <CreateWorkspaceModal
        isOpen={showCreateWs}
        onClose={() => setShowCreateWs(false)}
        onSuccess={(id) => onSelectWorkspace(id)}
      />

      {showAccountModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setShowAccountModal(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-gray-50 dark:bg-gray-950 p-6 shadow-2xl border border-gray-200 dark:border-gray-800 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                👤 Profile &amp; Security
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>
            <Suspense
              fallback={
                <p className="text-xs text-gray-500 dark:text-gray-400 py-4">Loading profile...</p>
              }
            >
              <AccountSecurityPanel />
            </Suspense>
          </div>
        </div>
      )}

      {activeWorkspace && onSelectProject && (
        <SearchModal
          isOpen={showSearch}
          workspaceId={activeWorkspace.id}
          onClose={() => setShowSearch(false)}
          onSelectProject={onSelectProject}
          onSelectTask={onSelectTask}
        />
      )}
    </div>
  )
}
