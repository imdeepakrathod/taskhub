import { useQuery } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import { fetchWorkspaceOverview } from '../api/workspacesApi'

export function useWorkspaceOverview(workspaceId: string) {
  return useQuery({
    queryKey: queryKeys.workspaces.overview(workspaceId),
    queryFn: () => fetchWorkspaceOverview(workspaceId),
    enabled: Boolean(workspaceId),
  })
}
