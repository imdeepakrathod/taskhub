import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createTaskWorklog,
  deleteTaskWorklog,
  fetchTaskWorklogs,
  type WorklogsResponse,
} from '../api/worklogsApi'
import type { CreateWorklogInput } from '../types'

export function useWorklogs(taskId: string) {
  return useQuery<WorklogsResponse>({
    queryKey: ['worklogs', taskId],
    queryFn: () => fetchTaskWorklogs(taskId),
    enabled: Boolean(taskId),
  })
}

export function useWorklogMutations(taskId: string, projectId?: string) {
  const queryClient = useQueryClient()

  const logWorkMutation = useMutation({
    mutationFn: (input: CreateWorklogInput) => createTaskWorklog(taskId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['worklogs', taskId] })
      if (projectId) {
        void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
      }
    },
  })

  const deleteLogMutation = useMutation({
    mutationFn: (worklogId: string) => deleteTaskWorklog(taskId, worklogId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['worklogs', taskId] })
      if (projectId) {
        void queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
      }
    },
  })

  return {
    logWork: logWorkMutation.mutateAsync,
    isLogging: logWorkMutation.isPending,
    deleteLog: deleteLogMutation.mutateAsync,
    isDeleting: deleteLogMutation.isPending,
  }
}
