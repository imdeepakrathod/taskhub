import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import {
  addTaskDependency,
  fetchTaskDependencies,
  removeTaskDependency,
} from '../api/dependenciesApi'
import type { TaskDependenciesResponse } from '../types'

export function useDependencies(taskId: string) {
  return useQuery<TaskDependenciesResponse>({
    queryKey: queryKeys.dependencies.byTask(taskId),
    queryFn: () => fetchTaskDependencies(taskId),
    enabled: Boolean(taskId),
  })
}

export function useDependencyMutations(taskId: string, projectId?: string) {
  const queryClient = useQueryClient()

  const invalidatePair = (blockingTaskId: string) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.dependencies.byTask(taskId) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.dependencies.byTask(blockingTaskId) })
    if (projectId) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.byProject(projectId) })
    }
  }

  const addMutation = useMutation({
    mutationFn: (blockingTaskId: string) => addTaskDependency(taskId, blockingTaskId),
    onSuccess: (_data, blockingTaskId) => invalidatePair(blockingTaskId),
  })

  const removeMutation = useMutation({
    mutationFn: (blockingTaskId: string) => removeTaskDependency(taskId, blockingTaskId),
    onSuccess: (_data, blockingTaskId) => invalidatePair(blockingTaskId),
  })

  return {
    addDependency: addMutation.mutateAsync,
    isAdding: addMutation.isPending,
    removeDependency: removeMutation.mutateAsync,
    isRemoving: removeMutation.isPending,
  }
}
