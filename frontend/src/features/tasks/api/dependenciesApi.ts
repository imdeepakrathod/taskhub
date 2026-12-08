import { api } from '../../../lib/axios'
import type { ApiSuccess } from '../../auth/types'
import type { TaskDependenciesResponse } from '../types'

export async function fetchTaskDependencies(taskId: string): Promise<TaskDependenciesResponse> {
  const response = await api.get<ApiSuccess<TaskDependenciesResponse>>(
    `/tasks/${taskId}/dependencies`,
  )
  return response.data.data
}

export async function addTaskDependency(
  taskId: string,
  blockingTaskId: string,
): Promise<TaskDependenciesResponse> {
  const response = await api.post<ApiSuccess<TaskDependenciesResponse>>(
    `/tasks/${taskId}/dependencies`,
    { blockingTaskId },
  )
  return response.data.data
}

export async function removeTaskDependency(
  taskId: string,
  blockingTaskId: string,
): Promise<TaskDependenciesResponse> {
  const response = await api.delete<ApiSuccess<TaskDependenciesResponse>>(
    `/tasks/${taskId}/dependencies/${blockingTaskId}`,
  )
  return response.data.data
}
