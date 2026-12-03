import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import {
  createTaskSubtask,
  deleteTaskSubtask,
  fetchTaskSubtasks,
  updateTaskSubtask,
  type SubtasksResponse,
} from '../api/subtasksApi'
import type { CreateSubtaskInput, UpdateSubtaskInput } from '../types'

export function useSubtasks(taskId: string) {
  return useQuery<SubtasksResponse>({
    queryKey: queryKeys.subtasks.byTask(taskId),
    queryFn: () => fetchTaskSubtasks(taskId),
    enabled: Boolean(taskId),
  })
}

export function useSubtaskMutations(taskId: string, projectId?: string) {
  const queryClient = useQueryClient()

  const invalidateRelated = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.subtasks.byTask(taskId) })
    if (projectId) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.byProject(projectId) })
    }
  }

  const createMutation = useMutation({
    mutationFn: (input: CreateSubtaskInput) => createTaskSubtask(taskId, input),
    onSuccess: invalidateRelated,
  })

  const updateMutation = useMutation({
    mutationFn: ({ subtaskId, input }: { subtaskId: string; input: UpdateSubtaskInput }) =>
      updateTaskSubtask(taskId, subtaskId, input),
    onMutate: async ({ subtaskId, input }) => {
      const key = queryKeys.subtasks.byTask(taskId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<SubtasksResponse>(key)

      if (previous) {
        const nextSubtasks = previous.subtasks.map((item) =>
          item.id === subtaskId ? { ...item, ...input } : item,
        )
        const total = nextSubtasks.length
        const completed = nextSubtasks.filter((s) => s.completed).length
        const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0

        queryClient.setQueryData<SubtasksResponse>(key, {
          subtasks: nextSubtasks,
          summary: { total, completed, progressPercent },
        })
      }

      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.subtasks.byTask(taskId), context.previous)
      }
    },
    onSettled: invalidateRelated,
  })

  const deleteMutation = useMutation({
    mutationFn: (subtaskId: string) => deleteTaskSubtask(taskId, subtaskId),
    onSuccess: invalidateRelated,
  })

  return {
    createSubtask: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateSubtask: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteSubtask: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  }
}
