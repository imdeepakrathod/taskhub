import { api } from '../../../lib/axios'
import type { ApiSuccess } from '../../auth/types'
import type { CreateWorkspaceInput, Workspace, WorkspaceOverview } from '../types'

export async function fetchWorkspaces(): Promise<Workspace[]> {
  const response = await api.get<ApiSuccess<{ workspaces: Workspace[] }>>('/workspaces')

  return response.data.data.workspaces
}

export async function fetchWorkspaceOverview(workspaceId: string): Promise<WorkspaceOverview> {
  const response = await api.get<ApiSuccess<{ overview: WorkspaceOverview }>>(
    `/workspaces/${workspaceId}/overview`,
  )

  return response.data.data.overview
}

export async function createWorkspace(input: CreateWorkspaceInput): Promise<Workspace> {
  const response = await api.post<ApiSuccess<{ workspace: Workspace }>>('/workspaces', input)

  return response.data.data.workspace
}

export async function updateWorkspace(workspaceId: string, name: string): Promise<Workspace> {
  const response = await api.patch<ApiSuccess<{ workspace: Workspace }>>(
    `/workspaces/${workspaceId}`,
    { name },
  )

  return response.data.data.workspace
}

export async function deleteWorkspace(workspaceId: string): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}`)
}
