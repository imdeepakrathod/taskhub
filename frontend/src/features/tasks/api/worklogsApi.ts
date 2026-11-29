import { api } from '../../../lib/axios'
import type { ApiSuccess } from '../../auth/types'
import type { CreateWorklogInput, Worklog, WorklogSummary } from '../types'

export type WorklogsResponse = {
  worklogs: Worklog[]
  summary: WorklogSummary
}

export async function fetchTaskWorklogs(taskId: string): Promise<WorklogsResponse> {
  const response = await api.get<ApiSuccess<WorklogsResponse>>(`/tasks/${taskId}/worklogs`)
  return response.data.data
}

export async function createTaskWorklog(
  taskId: string,
  input: CreateWorklogInput,
): Promise<{ worklog: Worklog; summary: WorklogSummary }> {
  const response = await api.post<ApiSuccess<{ worklog: Worklog; summary: WorklogSummary }>>(
    `/tasks/${taskId}/worklogs`,
    input,
  )
  return response.data.data
}

export async function deleteTaskWorklog(
  taskId: string,
  worklogId: string,
): Promise<{ message: string; summary: WorklogSummary }> {
  const response = await api.delete<ApiSuccess<{ message: string; summary: WorklogSummary }>>(
    `/tasks/${taskId}/worklogs/${worklogId}`,
  )
  return response.data.data
}
