import { api } from '../../../lib/axios'
import type { ApiSuccess } from '../../auth/types'
import type { CreateSubtaskInput, Subtask, SubtaskSummary, UpdateSubtaskInput } from '../types'

export type SubtasksResponse = {
  subtasks: Subtask[]
  summary: SubtaskSummary
}

export async function fetchTaskSubtasks(taskId: string): Promise<SubtasksResponse> {
  const response = await api.get<ApiSuccess<SubtasksResponse>>(`/tasks/${taskId}/subtasks`)
  return response.data.data
}

export async function createTaskSubtask(
  taskId: string,
  input: CreateSubtaskInput,
): Promise<{ subtask: Subtask; summary: SubtaskSummary }> {
  const response = await api.post<ApiSuccess<{ subtask: Subtask; summary: SubtaskSummary }>>(
    `/tasks/${taskId}/subtasks`,
    input,
  )
  return response.data.data
}

export async function updateTaskSubtask(
  taskId: string,
  subtaskId: string,
  input: UpdateSubtaskInput,
): Promise<{ subtask: Subtask; summary: SubtaskSummary }> {
  const response = await api.patch<ApiSuccess<{ subtask: Subtask; summary: SubtaskSummary }>>(
    `/tasks/${taskId}/subtasks/${subtaskId}`,
    input,
  )
  return response.data.data
}

export async function deleteTaskSubtask(
  taskId: string,
  subtaskId: string,
): Promise<{ message: string; summary: SubtaskSummary }> {
  const response = await api.delete<ApiSuccess<{ message: string; summary: SubtaskSummary }>>(
    `/tasks/${taskId}/subtasks/${subtaskId}`,
  )
  return response.data.data
}
