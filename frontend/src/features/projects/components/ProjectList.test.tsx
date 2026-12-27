import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ProjectList } from './ProjectList'

vi.mock('../hooks/useProjects', () => ({
  useProjects: () => ({
    data: [
      {
        id: 'proj-1',
        name: 'Core Platform',
        description: 'Backend API and auth services',
        workspaceId: 'ws-1',
        createdById: 'u-1',
        createdAt: new Date(2026, 10, 7, 10, 0, 0).toISOString(),
        updatedAt: new Date(2026, 10, 8, 10, 0, 0).toISOString(),
      },
    ],
    isLoading: false,
    error: null,
  }),
}))

vi.mock('../hooks/useCreateProject', () => ({
  useCreateProject: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}))

vi.mock('../../workspaces/hooks/useWorkspaceOverview', () => ({
  useWorkspaceOverview: () => ({
    data: {
      projectsHealth: [
        {
          id: 'proj-1',
          name: 'Core Platform',
          description: 'Backend API and auth services',
          updatedAt: new Date(2026, 10, 8, 10, 0, 0).toISOString(),
          totalTasks: 4,
          openTasks: 1,
          completedTasks: 3,
          completionPercentage: 75,
          overdueTasks: 1,
          blockedTasks: 2,
        },
      ],
    },
  }),
}))

describe('ProjectList', () => {
  it('displays open/total tasks, progress bar, overdue/blocked badges, and "7 Nov 2026" created date', () => {
    render(<ProjectList workspaceId="ws-1" workspaceName="Engineering" />)

    expect(screen.getByText('Core Platform')).toBeInTheDocument()
    expect(screen.getByText('1 open / 4 total')).toBeInTheDocument()
    expect(screen.getByText('1 overdue')).toBeInTheDocument()
    expect(screen.getByText('2 blocked')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('Created 7 Nov 2026')).toBeInTheDocument()
  })
})
