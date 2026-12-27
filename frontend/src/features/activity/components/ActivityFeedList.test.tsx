import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { formatActivityDateGroup } from '../../../lib/date'
import type { ActivityLog } from '../types'
import { ActivityFeedList } from './ActivityFeedList'

const now = new Date()
const todayIso = now.toISOString()
const olderDate = new Date(2026, 10, 7, 14, 0, 0)
const olderDateLabel = formatActivityDateGroup(olderDate)

const mockActivities: ActivityLog[] = [
  {
    id: 'act-1',
    action: 'TASK_STATUS_CHANGED',
    entityType: 'TASK',
    entityId: 'task-1',
    projectId: 'proj-1',
    metadata: {
      taskTitle: 'Implement mobile drawer navigation across workspace views',
      oldStatus: 'TODO',
      newStatus: 'IN_REVIEW',
    },
    createdAt: todayIso,
    project: { id: 'proj-1', name: 'UI Polish' },
    actor: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
  },
  {
    id: 'act-2',
    action: 'TASK_STATUS_CHANGED',
    entityType: 'TASK',
    entityId: 'task-1',
    projectId: 'proj-1',
    metadata: {
      taskTitle: 'Implement mobile drawer navigation across workspace views',
      oldStatus: 'BACKLOG',
      newStatus: 'TODO',
    },
    createdAt: new Date(now.getTime() - 60_000).toISOString(),
    project: { id: 'proj-1', name: 'UI Polish' },
    actor: { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' },
  },
  {
    id: 'act-3',
    action: 'TASK_CREATED',
    entityType: 'TASK',
    entityId: 'task-2',
    projectId: 'proj-1',
    metadata: {
      taskTitle: 'Audit date formatting helpers',
    },
    createdAt: olderDate.toISOString(),
    project: { id: 'proj-1', name: 'UI Polish' },
    actor: { id: 'u-2', name: 'Asha Verma', email: 'asha@taskhub.dev' },
  },
]

describe('ActivityFeedList', () => {
  it('groups compact activity rows by date and triggers Open task inline', async () => {
    const user = userEvent.setup()
    const onSelectTask = vi.fn()

    render(
      <ActivityFeedList
        activities={mockActivities}
        showProjectBadge
        groupByDate
        onSelectTask={onSelectTask}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: olderDateLabel })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /2 updates/i })).toBeInTheDocument()

    const openButtons = screen.getAllByRole('button', { name: /open task/i })
    expect(openButtons).toHaveLength(2)

    await user.click(openButtons[0])
    expect(onSelectTask).toHaveBeenCalledWith('proj-1', 'task-1')
  })
})
