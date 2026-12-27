import { describe, expect, it } from 'vitest'

import type { ActivityLog } from '../types'
import { groupConsecutiveActivities } from './groupActivities'

const baseActor = { id: 'u-1', name: 'Deepak Rathod', email: 'deepak@taskhub.dev' }

function makeActivity(overrides: Partial<ActivityLog> & { id: string }): ActivityLog {
  return {
    action: 'TASK_STATUS_CHANGED',
    entityType: 'TASK',
    entityId: 'task-1',
    projectId: 'proj-1',
    metadata: { taskTitle: 'Task One', oldStatus: 'TODO', newStatus: 'DONE' },
    createdAt: '2026-12-27T10:00:00.000Z',
    project: { id: 'proj-1', name: 'Core' },
    actor: baseActor,
    ...overrides,
  }
}

describe('groupConsecutiveActivities', () => {
  it('collapses consecutive repeated actions by the same actor on the same task', () => {
    const items: ActivityLog[] = [
      makeActivity({
        id: 'a1',
        metadata: { taskTitle: 'T1', oldStatus: 'TODO', newStatus: 'DONE' },
      }),
      makeActivity({
        id: 'a2',
        metadata: { taskTitle: 'T1', oldStatus: 'IN_REVIEW', newStatus: 'TODO' },
      }),
      makeActivity({
        id: 'a3',
        metadata: { taskTitle: 'T1', oldStatus: 'TODO', newStatus: 'IN_REVIEW' },
      }),
      makeActivity({ id: 'a4', entityId: 'task-2' }),
    ]

    const grouped = groupConsecutiveActivities(items)
    expect(grouped).toHaveLength(2)
    expect(grouped[0].count).toBe(3)
    expect(grouped[0].primary.id).toBe('a1')
    expect(grouped[0].items.map((i) => i.id)).toEqual(['a1', 'a2', 'a3'])
    expect(grouped[1].count).toBe(1)
  })

  it('keeps consecutive comments separate so previews remain visible', () => {
    const items: ActivityLog[] = [
      makeActivity({ id: 'c1', action: 'COMMENT_CREATED', entityType: 'COMMENT', entityId: 'c1' }),
      makeActivity({ id: 'c2', action: 'COMMENT_CREATED', entityType: 'COMMENT', entityId: 'c2' }),
    ]

    const grouped = groupConsecutiveActivities(items)
    expect(grouped).toHaveLength(2)
    expect(grouped[0].count).toBe(1)
    expect(grouped[1].count).toBe(1)
  })
})
