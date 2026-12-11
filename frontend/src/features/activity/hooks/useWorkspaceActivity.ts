import { useQuery } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import { fetchWorkspaceActivities } from '../api/activityApi'

export function useWorkspaceActivity(workspaceId: string) {
  return useQuery({
    queryKey: queryKeys.activity.byWorkspace(workspaceId),
    queryFn: () => fetchWorkspaceActivities(workspaceId),
    enabled: Boolean(workspaceId),
  })
}
