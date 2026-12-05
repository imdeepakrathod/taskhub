import { useMutation, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import {
  attachLabelToTask,
  createWorkspaceLabel,
  deleteWorkspaceLabel,
  detachLabelFromTask,
  updateWorkspaceLabel,
} from '../api/labelsApi'
import type { CreateLabelInput, UpdateLabelInput } from '../types'

export function useLabelMutations(workspaceId: string, projectId?: string) {
  const queryClient = useQueryClient()

  const invalidateLabels = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.labels.byWorkspace(workspaceId),
    })
  }

  const invalidateTasks = () => {
    if (projectId) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.byProject(projectId),
      })
    } else {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.all,
      })
    }
    void queryClient.invalidateQueries({
      queryKey: queryKeys.myTasks.byWorkspace(workspaceId),
    })
  }

  const createMutation = useMutation({
    mutationFn: (input: CreateLabelInput) => createWorkspaceLabel(workspaceId, input),
    onSuccess: invalidateLabels,
  })

  const updateMutation = useMutation({
    mutationFn: ({ labelId, input }: { labelId: string; input: UpdateLabelInput }) =>
      updateWorkspaceLabel(workspaceId, labelId, input),
    onSuccess: () => {
      invalidateLabels()
      invalidateTasks()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (labelId: string) => deleteWorkspaceLabel(workspaceId, labelId),
    onSuccess: () => {
      invalidateLabels()
      invalidateTasks()
    },
  })

  const attachMutation = useMutation({
    mutationFn: ({ taskId, labelId }: { taskId: string; labelId: string }) =>
      attachLabelToTask(taskId, labelId),
    onSuccess: invalidateTasks,
  })

  const detachMutation = useMutation({
    mutationFn: ({ taskId, labelId }: { taskId: string; labelId: string }) =>
      detachLabelFromTask(taskId, labelId),
    onSuccess: invalidateTasks,
  })

  return {
    createLabel: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateLabel: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteLabel: deleteMutation.mutateAsync,
    attachLabel: attachMutation.mutateAsync,
    detachLabel: detachMutation.mutateAsync,
  }
}
