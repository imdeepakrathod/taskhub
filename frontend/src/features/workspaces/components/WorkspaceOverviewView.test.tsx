import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { WorkspaceOverview } from '../types'
import { WorkspaceOverviewView } from './WorkspaceOverviewView'

const pastDueIso = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()

const mockOverview: WorkspaceOverview = {
  summary: {
    totalProjects: 2,
    totalMembers: 4,
    totalTasks: 4,
    openTasks: 2,
    completedTasks: 2,
    completionPercentage: 50,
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
      openTasks: 2,
      completedTasks: 2,
      completionPercentage: 50,
      overdueTasks: 1,
      blockedTasks: 1,
    },
  ],
  needsAttention: [
    {
      id: 'task-88',
      title: 'Fix OAuth redirect edge case',
      status: 'IN_REVIEW',
      priority: 'URGENT',
      dueDate: pastDueIso,
      isOverdue: true,
      blockerCount: 0,
      project: { id: 'proj-1', name: 'Platform Security' },
      assignee: { id: 'u-1', name: 'Deepak Rathod' },
    },
    {
      id: 'task-99',
      title: 'Ship webhook retry queue',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: null,
      isOverdue: false,
      blockerCount: 2,
      project: { id: 'proj-1', name: 'Platform Security' },
      assignee: { id: 'u-1', name: 'Deepak Rathod' },
    },
  ],
  recentActivities: [
    {
      id: 'act-1',
      action: 'TASK_STATUS_CHANGED',
      entityType: 'TASK',
      entityId: 'task-88',
      projectId: 'proj-1',
      metadata: {
        taskTitle: 'Fix OAuth redirect edge case',
        oldStatus: 'TODO',
        newStatus: 'IN_REVIEW',
      },
      createdAt: new Date().toISOString(),
      project: { id: 'proj-1', name: 'Platform Security' },
      actor: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
    },
    {
      id: 'act-2',
      action: 'TASK_STATUS_CHANGED',
      entityType: 'TASK',
      entityId: 'task-88',
      projectId: 'proj-1',
      metadata: {
        taskTitle: 'Fix OAuth redirect edge case',
        oldStatus: 'DONE',
        newStatus: 'TODO',
      },
      createdAt: new Date(Date.now() - 60_000).toISOString(),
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
  it('renders KPIs, Needs attention list, readable statuses, grouped activity, and deep navigation handlers', async () => {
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
    expect(screen.getAllByText('50%').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('(2/4 done)')).toBeInTheDocument()
    expect(screen.getByText('2h 30m')).toBeInTheDocument()

    // Needs attention section renders readable status ("In review", not IN_REVIEW) and opens task
    expect(screen.getByText('Needs attention (2)')).toBeInTheDocument()
    expect(screen.getByText('Fix OAuth redirect edge case')).toBeInTheDocument()
    expect(screen.getByText('Ship webhook retry queue')).toBeInTheDocument()
    expect(screen.getAllByText(/In review/).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText(/IN_REVIEW/)).not.toBeInTheDocument()

    // Repeated consecutive status moves grouped cleanly
    expect(screen.getByRole('button', { name: /2 updates/i })).toBeInTheDocument()

    await user.click(screen.getByText('Fix OAuth redirect edge case'))
    expect(onSelectTask).toHaveBeenCalledWith('proj-1', 'task-88')

    await user.click(screen.getByRole('heading', { name: /Platform Security/i }))
    expect(onOpenProject).toHaveBeenCalledWith('proj-1', 'Platform Security')

    await user.click(screen.getByRole('button', { name: /open task/i }))
    expect(onSelectTask).toHaveBeenCalledWith('proj-1', 'task-88')

    await user.click(screen.getByRole('button', { name: /new project/i }))
    expect(onOpenCreateProject).toHaveBeenCalledTimes(1)
  })

  it('opens filtered Overdue and Blocked task drawers when stat cards are clicked', async () => {
    const user = userEvent.setup()
    const onSelectTask = vi.fn()

    render(
      <WorkspaceOverviewView
        workspaceId="ws-1"
        workspaceName="Engineering"
        onOpenProject={vi.fn()}
        onSelectTask={onSelectTask}
        onOpenCreateProject={vi.fn()}
        onNavigateView={vi.fn()}
      />,
    )

    // Clicking Overdue Tasks card opens drawer with only overdue tasks
    await user.click(screen.getByRole('button', { name: /overdue tasks/i }))
    const overdueDialog = screen.getByRole('dialog')
    expect(overdueDialog).toHaveTextContent('Overdue Tasks (1)')
    expect(overdueDialog).toHaveTextContent('Fix OAuth redirect edge case')
    expect(overdueDialog).not.toHaveTextContent('Ship webhook retry queue')

    await user.click(screen.getByRole('button', { name: /close task list/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // Clicking Blocked Tasks card opens drawer with only blocked tasks and opens task on click
    await user.click(screen.getByRole('button', { name: /blocked tasks/i }))
    const blockedDialog = screen.getByRole('dialog')
    expect(blockedDialog).toHaveTextContent('Blocked Tasks (1)')
    expect(blockedDialog).toHaveTextContent('Ship webhook retry queue')
    expect(blockedDialog).not.toHaveTextContent('Fix OAuth redirect edge case')

    await user.click(blockedDialog.querySelector('button:not([aria-label="Close task list"])')!)
    expect(onSelectTask).toHaveBeenCalledWith('proj-1', 'task-99')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
