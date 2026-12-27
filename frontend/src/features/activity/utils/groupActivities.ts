import type { ActivityLog } from '../types'

export type GroupedActivityItem = {
  key: string
  primary: ActivityLog
  items: ActivityLog[]
  count: number
}

function getSubType(activity: ActivityLog): string {
  return String(activity.metadata?.type ?? '')
}

function isSameGroup(a: ActivityLog, b: ActivityLog): boolean {
  if (a.action === 'COMMENT_CREATED' || b.action === 'COMMENT_CREATED') {
    return false
  }

  return (
    a.actor.id === b.actor.id &&
    a.action === b.action &&
    a.entityId === b.entityId &&
    a.entityType === b.entityType &&
    getSubType(a) === getSubType(b)
  )
}

/**
 * Collapse consecutive repeated actions by the same actor on the same entity
 * into a single expandable summary item to reduce timeline noise.
 */
export function groupConsecutiveActivities(activities: ActivityLog[]): GroupedActivityItem[] {
  const groups: GroupedActivityItem[] = []

  for (const activity of activities) {
    const previous = groups[groups.length - 1]
    if (previous && isSameGroup(previous.primary, activity)) {
      previous.items.push(activity)
      previous.count = previous.items.length
    } else {
      groups.push({
        key: activity.id,
        primary: activity,
        items: [activity],
        count: 1,
      })
    }
  }

  return groups
}
