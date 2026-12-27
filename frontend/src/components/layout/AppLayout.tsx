import { Suspense, lazy, useEffect, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  FolderKanban,
  Hash,
  Home,
  Menu,
  Plus,
  Search,
  Settings,
  Tag,
  Target,
  Users,
  X,
} from 'lucide-react'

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
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Global Shortcut: Cmd+K / Ctrl+K & Escape closes mobile nav
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (activeWorkspace) {
          setShowSearch((prev) => !prev)
        }
      } else if (e.key === 'Escape') {
        setMobileNavOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeWorkspace])

  const handleNavigateAndClose = (view: AppView) => {
    setMobileNavOpen(false)
    onNavigate(view)
  }

  const navItems: { view: AppView; label: string; icon: React.ReactNode; isActive: boolean }[] = [
    {
      view: 'overview',
      label: 'Overview',
      icon: <Home className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'overview',
    },
    {
      view: 'projects',
      label: 'All Projects',
      icon: <FolderKanban className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'projects' && !activeProject,
    },
    {
      view: 'my-tasks',
      label: 'My Tasks',
      icon: <Target className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'my-tasks',
    },
    {
      view: 'labels',
      label: 'Labels',
      icon: <Tag className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'labels',
    },
    {
      view: 'activity',
      label: 'Activity',
      icon: <Clock className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'activity',
    },
    {
      view: 'team',
      label: 'Team',
      icon: <Users className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'team',
    },
    {
      view: 'settings',
      label: 'Settings',
      icon: <Settings className="h-4 w-4 shrink-0" />,
      isActive: activeView === 'settings',
    },
  ]

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* ── Responsive Left Sidebar ───────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col justify-between shrink-0 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto flex-1">
          {/* Logo / Brand */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shadow-xs">
                T
              </div>
              <span className="font-bold tracking-tight text-gray-900 dark:text-gray-100 text-base">
                TaskHub
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Workspace Switcher */}
          <div className="p-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowWsMenu(!showWsMenu)}
                className="flex w-full items-center justify-between rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/60 p-2.5 text-left hover:bg-gray-100/80 dark:hover:bg-gray-800 transition cursor-pointer"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-[11px] text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider">
                    Workspace
                  </div>
                  <div className="truncate font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {activeWorkspace ? activeWorkspace.name : 'Select workspace'}
                  </div>
                </div>
                <ChevronsUpDown className="h-4 w-4 text-gray-500 dark:text-gray-400 shrink-0" />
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
                          setMobileNavOpen(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                          activeWorkspace?.id === ws.id
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 font-semibold text-indigo-700 dark:text-indigo-300'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        <span className="truncate">{ws.name}</span>
                        {activeWorkspace?.id === ws.id && (
                          <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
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
                      <Plus className="h-3.5 w-3.5" />
                      <span>New workspace</span>
                    </button>

                    {activeWorkspace && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowWsMenu(false)
                          handleNavigateAndClose('settings')
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                      >
                        <Settings className="h-3.5 w-3.5" />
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
            {navItems.map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNavigateAndClose(item.view)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 transition cursor-pointer ${
                  item.isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* ── Projects Tree ──────────────────────────────────── */}
          {activeWorkspace && projects && projects.length > 0 && (
            <div className="mt-4 px-3 pb-4">
              <div className="mb-3 border-t border-gray-100 dark:border-gray-800" />

              <div className="group flex items-center justify-between px-2 py-1 mb-1 text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                <button
                  type="button"
                  onClick={() => setProjectsExpanded(!projectsExpanded)}
                  className="flex items-center gap-1.5 hover:text-gray-900 dark:hover:text-gray-200 transition cursor-pointer"
                >
                  {projectsExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  <span>Projects</span>
                  <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                    {projects.length}
                  </span>
                </button>
                {onOpenCreateProject && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false)
                      onOpenCreateProject()
                    }}
                    title="New project"
                    aria-label="New project"
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {projectsExpanded && (
                <div className="space-y-0.5 max-h-60 overflow-y-auto pl-1 pr-1">
                  {projects.map((proj) => {
                    const isActive = activeProject?.id === proj.id && activeView === 'projects'
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          setMobileNavOpen(false)
                          onSelectProject?.(proj)
                        }}
                        className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100/80 dark:hover:bg-gray-800/60 hover:text-gray-900 dark:hover:text-gray-100'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Hash
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive
                                ? 'text-indigo-600 dark:text-indigo-300'
                                : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200'
                            }`}
                          />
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
                setMobileNavOpen(false)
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
                <div className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                  {user?.name}
                </div>
                <div className="truncate text-xs text-gray-600 dark:text-gray-400">
                  {user?.email}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              title="Log out"
              className="shrink-0 rounded-md border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Full-Width Content Area ───────────────────────── */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {/* Top Navbar */}
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800 bg-white/85 dark:bg-gray-900/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 transition-colors">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-gray-200 dark:border-gray-700 p-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>

            <span className="hidden sm:inline shrink-0">Workspaces</span>
            <span className="hidden sm:inline shrink-0">/</span>
            {activeWorkspace ? (
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="font-semibold text-gray-900 dark:text-gray-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer truncate max-w-[130px] sm:max-w-xs"
              >
                {activeWorkspace.name}
              </button>
            ) : (
              <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                Dashboard
              </span>
            )}
            {activeView === 'projects' ? (
              activeProject ? (
                <>
                  <span className="shrink-0">/</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    className="hidden md:inline hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer shrink-0"
                  >
                    Projects
                  </button>
                  <span className="hidden md:inline shrink-0">/</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {activeProject.name}
                  </span>
                </>
              ) : (
                <>
                  <span className="shrink-0">/</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    Projects
                  </span>
                </>
              )
            ) : (
              activeWorkspace && (
                <>
                  <span className="shrink-0">/</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {VIEW_LABELS[activeView]}
                  </span>
                </>
              )
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {activeWorkspace && (
              <>
                <button
                  type="button"
                  onClick={() => setShowSearch(true)}
                  aria-label="Quick search"
                  className="flex items-center gap-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800 px-2.5 sm:px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden md:inline font-medium">Quick search...</span>
                  <kbd className="hidden md:inline rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600 dark:text-gray-200 shadow-2xs">
                    Ctrl K
                  </kbd>
                </button>

                <NotificationBell workspaceId={activeWorkspace.id} />
              </>
            )}

            <ThemeToggle />
          </div>
        </header>

        {/* Full-Width Page Content */}
        <div className="w-full p-4 sm:p-6 lg:p-8">{children}</div>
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
                Profile &amp; Security
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                aria-label="Close modal"
                className="rounded-md p-1 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Suspense
              fallback={
                <p className="text-xs text-gray-600 dark:text-gray-300 py-4">Loading profile...</p>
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
