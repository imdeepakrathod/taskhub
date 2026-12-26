import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'

import { AppLayout, type AppView } from '../components/layout/AppLayout'
import { useAuth } from '../features/auth/hooks/useAuth'
import { CreateProjectModal } from '../features/projects/components/CreateProjectModal'
import { useProjects } from '../features/projects/hooks/useProjects'
import { useWorkspaces } from '../features/workspaces/hooks/useWorkspaces'

const WorkspaceOverviewView = lazy(() =>
  import('../features/workspaces/components/WorkspaceOverviewView').then((m) => ({
    default: m.WorkspaceOverviewView,
  })),
)
const WorkspaceSettingsView = lazy(() =>
  import('../features/workspaces/components/WorkspaceSettingsView').then((m) => ({
    default: m.WorkspaceSettingsView,
  })),
)
const WorkspaceActivityView = lazy(() =>
  import('../features/activity/components/WorkspaceActivityView').then((m) => ({
    default: m.WorkspaceActivityView,
  })),
)
const MembersList = lazy(() =>
  import('../features/members/components/MembersList').then((m) => ({ default: m.MembersList })),
)
const LabelsManagerView = lazy(() =>
  import('../features/labels/components/LabelsManagerView').then((m) => ({
    default: m.LabelsManagerView,
  })),
)
const MyTasksView = lazy(() =>
  import('../features/tasks/components/MyTasksView').then((m) => ({ default: m.MyTasksView })),
)
const ProjectList = lazy(() =>
  import('../features/projects/components/ProjectList').then((m) => ({ default: m.ProjectList })),
)
const KanbanBoard = lazy(() =>
  import('../features/tasks/components/KanbanBoard').then((m) => ({ default: m.KanbanBoard })),
)

const LAST_WORKSPACE_KEY = 'taskhub_active_workspace_id'

function getStoredWorkspaceId(): string | null {
  try {
    return localStorage.getItem(LAST_WORKSPACE_KEY)
  } catch {
    return null
  }
}

function saveStoredWorkspaceId(workspaceId: string) {
  try {
    localStorage.setItem(LAST_WORKSPACE_KEY, workspaceId)
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

const VALID_VIEWS = new Set<AppView>([
  'overview',
  'projects',
  'my-tasks',
  'labels',
  'activity',
  'team',
  'settings',
])

function resolveViewFromPath(pathname: string, projectId?: string): AppView {
  if (projectId) return 'projects'
  const segment = pathname.split('/').filter(Boolean).pop()
  if (segment && VALID_VIEWS.has(segment as AppView)) {
    return segment as AppView
  }
  return 'overview'
}

function ViewLoader({ label = 'Loading view...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16 text-sm font-medium text-gray-500 dark:text-gray-400">
      {label}
    </div>
  )
}

function withViewSuspense(node: ReactNode, label?: string) {
  return <Suspense fallback={<ViewLoader label={label} />}>{node}</Suspense>
}

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { workspaceId: routeWorkspaceId, projectId: routeProjectId } = useParams<{
    workspaceId?: string
    projectId?: string
  }>()

  const { data: workspaces = [], isLoading, isError } = useWorkspaces()
  const [showCreateProject, setShowCreateProject] = useState(false)

  const activeWorkspace = routeWorkspaceId
    ? (workspaces.find((w) => w.id === routeWorkspaceId) ?? null)
    : null

  const activeView = resolveViewFromPath(location.pathname, routeProjectId)
  const { data: projects = [], isLoading: projectsLoading } = useProjects(activeWorkspace?.id ?? '')

  useEffect(() => {
    if (activeWorkspace) {
      saveStoredWorkspaceId(activeWorkspace.id)
    }
  }, [activeWorkspace])

  const selectedProject =
    routeProjectId && activeWorkspace
      ? (projects.find((p) => p.id === routeProjectId) ?? null)
      : null

  const navigateToWorkspace = (id: string) => {
    saveStoredWorkspaceId(id)
    navigate(`/w/${id}/overview`)
  }

  const navigateToView = (view: AppView) => {
    if (!activeWorkspace) return
    navigate(`/w/${activeWorkspace.id}/${view}`)
  }

  const navigateToProject = (projectId: string, taskId?: string) => {
    if (!activeWorkspace) return
    const base = `/w/${activeWorkspace.id}/projects/${projectId}`
    navigate(taskId ? `${base}?task=${encodeURIComponent(taskId)}` : base)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Loading TaskHub...</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-6 text-center text-sm text-red-600 dark:text-red-400">
          Failed to load workspaces. Please refresh the page.
        </div>
      </div>
    )
  }

  // Redirect /dashboard directly to the user's preferred/default workspace URL
  if (!routeWorkspaceId && workspaces.length > 0) {
    const storedId = getStoredWorkspaceId()
    const target = workspaces.find((w) => w.id === storedId) ?? workspaces[0]
    return <Navigate to={`/w/${target.id}/overview`} replace />
  }

  // If URL specifies a deleted or inaccessible workspaceId when other workspaces exist
  if (routeWorkspaceId && !activeWorkspace) {
    if (workspaces.length === 0) {
      return <Navigate to="/dashboard" replace />
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950 p-6">
        <div className="max-w-md rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 text-center shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            Workspace not found
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            This workspace either does not exist or you no longer have access to it.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/w/${workspaces[0].id}/overview`, { replace: true })}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
          >
            Go to {workspaces[0].name}
          </button>
        </div>
      </div>
    )
  }

  const renderContent = () => {
    if (!activeWorkspace) {
      return (
        <div className="rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-800 p-12 text-center">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            No workspace selected
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create or select a workspace from the sidebar to view its projects.
          </p>
        </div>
      )
    }

    if (activeView === 'overview') {
      return withViewSuspense(
        <WorkspaceOverviewView
          workspaceId={activeWorkspace.id}
          workspaceName={activeWorkspace.name}
          onOpenProject={(projId) => navigateToProject(projId)}
          onSelectTask={(projId, taskId) => navigateToProject(projId, taskId)}
          onOpenCreateProject={() => setShowCreateProject(true)}
          onNavigateView={(view) => navigateToView(view)}
        />,
        'Loading overview...',
      )
    }

    if (activeView === 'activity') {
      return withViewSuspense(
        <WorkspaceActivityView
          workspaceId={activeWorkspace.id}
          onSelectProject={(projId) => navigateToProject(projId)}
          onSelectTask={(projId, taskId) => navigateToProject(projId, taskId)}
        />,
        'Loading activity...',
      )
    }

    if (activeView === 'team') {
      return withViewSuspense(
        <MembersList
          workspaceId={activeWorkspace.id}
          currentUserRole={activeWorkspace.role}
          currentUserId={user?.id ?? ''}
        />,
        'Loading team...',
      )
    }

    if (activeView === 'settings') {
      return withViewSuspense(
        <WorkspaceSettingsView
          key={activeWorkspace.id}
          workspace={activeWorkspace}
          onNavigateView={(view) => navigateToView(view)}
          onWorkspaceDeleted={() => {
            const remaining = workspaces.filter((w) => w.id !== activeWorkspace.id)
            if (remaining.length > 0) {
              navigateToWorkspace(remaining[0].id)
            } else {
              navigate('/dashboard', { replace: true })
            }
          }}
        />,
        'Loading settings...',
      )
    }

    if (activeView === 'labels') {
      return withViewSuspense(
        <LabelsManagerView workspaceId={activeWorkspace.id} />,
        'Loading labels...',
      )
    }

    if (activeView === 'my-tasks') {
      return withViewSuspense(
        <MyTasksView
          workspaceId={activeWorkspace.id}
          onSelectTask={(task) => navigateToProject(task.projectId, task.id)}
        />,
        'Loading your tasks...',
      )
    }

    if (routeProjectId) {
      if (projectsLoading) {
        return <ViewLoader label="Loading project..." />
      }

      if (!selectedProject) {
        return (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-10 text-center space-y-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Project not found
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              The project in this link was deleted or does not belong to {activeWorkspace.name}.
            </p>
            <button
              type="button"
              onClick={() => navigate(`/w/${activeWorkspace.id}/projects`)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
            >
              Back to All Projects
            </button>
          </div>
        )
      }

      return withViewSuspense(
        <KanbanBoard
          key={selectedProject.id}
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          workspaceId={activeWorkspace.id}
          onBack={() => navigate(`/w/${activeWorkspace.id}/projects`)}
        />,
        'Loading board...',
      )
    }

    return withViewSuspense(
      <ProjectList
        workspaceId={activeWorkspace.id}
        workspaceName={activeWorkspace.name}
        onSelectProject={(project) => navigateToProject(project.id)}
      />,
      'Loading projects...',
    )
  }

  return (
    <>
      <AppLayout
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        activeView={activeView}
        projects={projects}
        activeProject={selectedProject}
        onSelectWorkspace={navigateToWorkspace}
        onNavigate={navigateToView}
        onSelectProject={(project) => navigateToProject(project.id)}
        onSelectTask={(task) => navigateToProject(task.projectId, task.id)}
        onOpenCreateProject={() => setShowCreateProject(true)}
        onOpenProfileSettings={() => {
          if (activeWorkspace) {
            navigate(`/w/${activeWorkspace.id}/settings?section=account`)
          }
        }}
      >
        {renderContent()}
      </AppLayout>

      {activeWorkspace && (
        <CreateProjectModal
          isOpen={showCreateProject}
          workspaceId={activeWorkspace.id}
          onClose={() => setShowCreateProject(false)}
        />
      )}
    </>
  )
}
