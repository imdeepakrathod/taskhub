import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthContext } from '../../auth/AuthContext'
import type { Task } from '../types'
import { KanbanBoard } from './KanbanBoard'

const sampleTasks: Task[] = [
  {
    id: 'task-1',
    title: 'Configure rate limiter',
    description: 'Protect auth endpoints',
    status: 'TODO',
    priority: 'URGENT',
    position: 0,
    dueDate: null,
    estimatedMinutes: 60,
    projectId: 'proj-1',
    assigneeId: 'u-1',
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    assignee: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
  },
  {
    id: 'task-2',
    title: 'Write Vitest smoke tests',
    description: 'Cover routing and Kanban filters',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    position: 0,
    dueDate: null,
    estimatedMinutes: 90,
    projectId: 'proj-1',
    assigneeId: 'u-1',
    createdAt: '2026-12-21T10:00:00.000Z',
    updatedAt: '2026-12-21T10:00:00.000Z',
    assignee: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
  },
]

vi.mock('../hooks/useTasks', () => ({
  useTasks: () => ({
    data: sampleTasks,
    isLoading: false,
    error: null,
  }),
}))

const mockUpdateTask = vi.fn()

vi.mock('../hooks/useTaskMutations', () => ({
  useTaskMutations: () => ({
    createTask: vi.fn(),
    updateTask: mockUpdateTask,
    deleteTask: vi.fn(),
  }),
}))

vi.mock('../hooks/useProjectSocket', () => ({
  useProjectSocket: () => ({ isConnected: true }),
}))

vi.mock('../../members/hooks/useMembers', () => ({
  useMembers: () => ({
    data: [
      {
        id: 'm-1',
        role: 'OWNER',
        user: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
      },
    ],
  }),
}))

vi.mock('../../labels', () => ({
  LabelBadge: ({ name }: { name: string }) => <span>{name}</span>,
  useLabels: () => ({ data: [] }),
  useLabelMutations: () => ({
    attachLabel: vi.fn(),
    detachLabel: vi.fn(),
  }),
}))

vi.mock('../../labels/hooks/useLabels', () => ({
  useLabels: () => ({ data: [] }),
}))

vi.mock('../../comments', () => ({
  CommentThread: () => <div data-testid="comments-stub" />,
}))

vi.mock('../../attachments', () => ({
  AttachmentList: () => <div data-testid="attachments-stub" />,
}))

vi.mock('./TaskSubtasksSection', () => ({
  TaskSubtasksSection: () => <div data-testid="subtasks-stub" />,
}))

vi.mock('./TaskWorklogsSection', () => ({
  TaskWorklogsSection: () => <div data-testid="worklogs-stub" />,
}))

vi.mock('./TaskDependenciesSection', () => ({
  TaskDependenciesSection: () => <div data-testid="dependencies-stub" />,
}))

function UrlDisplay() {
  const location = useLocation()
  return <span data-testid="board-url">{`${location.pathname}${location.search}`}</span>
}

function renderBoard(initialEntry = '/w/ws-1/projects/proj-1') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          user: {
            id: 'u-1',
            name: 'Deepak Rathod',
            email: 'deepak@taskhub.dev',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          accessToken: 'jwt',
          isAuthenticated: true,
          isBootstrapping: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route
              path="/w/:workspaceId/projects/:projectId"
              element={
                <>
                  <UrlDisplay />
                  <KanbanBoard
                    projectId="proj-1"
                    projectName="TaskHub Hardening"
                    workspaceId="ws-1"
                    onBack={vi.fn()}
                  />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('KanbanBoard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('filters tasks via search input and priority selector', async () => {
    const user = userEvent.setup()
    renderBoard()

    expect(screen.getByText('Showing 2 of 2 tasks')).toBeInTheDocument()
    expect(screen.getByText('Configure rate limiter')).toBeInTheDocument()
    expect(screen.getByText('Write Vitest smoke tests')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Search tasks...'), 'Vitest')
    expect(screen.getByText('Showing 1 of 2 tasks')).toBeInTheDocument()
    expect(screen.queryByText('Configure rate limiter')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /clear filters/i }))
    expect(screen.getByText('Showing 2 of 2 tasks')).toBeInTheDocument()

    await user.selectOptions(screen.getByDisplayValue('All Priorities'), 'URGENT')
    expect(screen.getByText('Showing 1 of 2 tasks')).toBeInTheDocument()
    expect(screen.getByText('Configure rate limiter')).toBeInTheDocument()
  })

  it('auto-opens linked task from ?task= query param and copies direct URL to clipboard', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    renderBoard('/w/ws-1/projects/proj-1?task=task-2')

    expect(await screen.findByText('Task Details')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Write Vitest smoke tests' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /copy link/i }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/w/ws-1/projects/proj-1?task=task-2`,
      )
    })
    expect(screen.getByRole('button', { name: /copied/i })).toBeInTheDocument()
  })

  it('shows dismissible banner when linked task does not exist and switches views via URL', async () => {
    const user = userEvent.setup()
    renderBoard('/w/ws-1/projects/proj-1?task=missing-task')

    expect(screen.getByText(/linked task could not be found/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /dismiss/i }))

    expect(screen.queryByText(/linked task could not be found/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('board-url')).toHaveTextContent('/w/ws-1/projects/proj-1')

    await user.click(screen.getByRole('button', { name: /list/i }))
    expect(screen.getByTestId('board-url')).toHaveTextContent('/w/ws-1/projects/proj-1?view=list')
  })

  it('removes status dropdowns from board cards, supports Move to menu, and groups secondary actions under More', async () => {
    const user = userEvent.setup()
    renderBoard()

    // Only the 4 filter bar selects exist (no per-card <select> status dropdowns)
    expect(screen.getAllByRole('combobox')).toHaveLength(4)

    // Primary Add task button is present and secondary items sit under More
    expect(screen.getByRole('button', { name: /add task$/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /export csv/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^more$/i }))
    expect(screen.getByRole('menuitem', { name: /manage labels/i })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /project settings/i })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /export csv/i })).toBeInTheDocument()

    // Move to menu changes task status cleanly without dropdown clutter
    const moveButtons = screen.getAllByRole('button', { name: /move to/i })
    await user.click(moveButtons[0])
    await user.click(screen.getByRole('menuitem', { name: 'In review' }))

    expect(mockUpdateTask).toHaveBeenCalledWith({
      taskId: 'task-1',
      input: { status: 'IN_REVIEW' },
    })
  })
})
