import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { WorkspaceOverview } from '../types'
import { WorkspaceOverviewView } from './WorkspaceOverviewView'

const mockOverview: WorkspaceOverview = {
  summary: {
    totalProjects: 2,
    totalMembers: 4,
    totalTasks: 4,
    openTasks: 1,
    completedTasks: 3,
    completionPercentage: 75,
    overdueTasks: 1,
    blockedTasks: 1,
    totalEstimatedMinutes: 240,
    totalLoggedMinutes: 150,
  },
  projectsHealth: [
    {
      id: 'proj-1',
      name: 'Platform Security',
      description: 'Rate limiting and Swagger UI',
      updatedAt: '2026-12-24T12:00:00.000Z',
      totalTasks: 4,
      openTasks: 1,
      completedTasks: 3,
      completionPercentage: 75,
      overdueTasks: 1,
      blockedTasks: 1,
    },
  ],
  recentActivities: [
    {
      id: 'act-1',
      action: 'TASK_CREATED',
      entityType: 'TASK',
      entityId: 'task-88',
      projectId: 'proj-1',
      metadata: { taskTitle: 'Add Swagger OpenAPI docs' },
      createdAt: new Date().toISOString(),
      project: { id: 'proj-1', name: 'Platform Security' },
      actor: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
    },
  ],
}

vi.mock('../hooks/useWorkspaceOverview', () => ({
  useWorkspaceOverview: () => ({
    data: mockOverview,
    isLoading: false,
    error: null,
  }),
}))

describe('WorkspaceOverviewView', () => {
  it('renders executive KPIs and triggers deep project/task navigation handlers', async () => {
    const user = userEvent.setup()
    const onOpenProject = vi.fn()
    const onSelectTask = vi.fn()
    const onOpenCreateProject = vi.fn()
    const onNavigateView = vi.fn()

    render(
      <WorkspaceOverviewView
        workspaceId="ws-1"
        workspaceName="Engineering"
        onOpenProject={onOpenProject}
        onSelectTask={onSelectTask}
        onOpenCreateProject={onOpenCreateProject}
        onNavigateView={onNavigateView}
      />,
    )

    expect(screen.getByText('Engineering Overview')).toBeInTheDocument()
    expect(screen.getAllByText('75%').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('(3/4 done)')).toBeInTheDocument()
    expect(screen.getByText('2h 30m')).toBeInTheDocument()

    await user.click(screen.getByRole('heading', { name: /Platform Security/i }))
    expect(onOpenProject).toHaveBeenCalledWith('proj-1', 'Platform Security')

    await user.click(screen.getByRole('button', { name: /open task/i }))
    expect(onSelectTask).toHaveBeenCalledWith('proj-1', 'task-88')

    await user.click(screen.getByRole('button', { name: /\+ new project/i }))
    expect(onOpenCreateProject).toHaveBeenCalledTimes(1)
  })
})
