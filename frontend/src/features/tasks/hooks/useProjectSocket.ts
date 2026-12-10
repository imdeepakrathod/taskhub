import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import { getSocket } from '../../../lib/socket'
import type { Task } from '../types'

export function useProjectSocket(projectId: string, workspaceId: string) {
  const queryClient = useQueryClient()
  // Initial state directly socket se check ho rahi hai!
  const [isConnected, setIsConnected] = useState(() => getSocket().connected)

  useEffect(() => {
    if (!projectId) return

    const socket = getSocket()

    if (!socket.connected) {
      socket.connect()
    }

    // Join this specific project room
    socket.emit('project:join', projectId)

    const onConnect = () => setIsConnected(true)
    const onDisconnect = () => setIsConnected(false)

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)

    // ── Real-Time Event Handlers ─────────────────────────

    const invalidateAnalyticsAndActivity = () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.projects.analytics(workspaceId, projectId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.activity.byProject(projectId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.workspaces.overview(workspaceId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.activity.byWorkspace(workspaceId),
      })
    }

    const onTaskCreated = (newTask: Task) => {
      queryClient.setQueryData<Task[]>(queryKeys.tasks.byProject(projectId), (oldTasks = []) => {
        if (oldTasks.some((t) => t.id === newTask.id)) return oldTasks

        return [newTask, ...oldTasks]
      })
      invalidateAnalyticsAndActivity()
    }

    const onTaskUpdated = (updatedTask: Task) => {
      queryClient.setQueryData<Task[]>(queryKeys.tasks.byProject(projectId), (oldTasks = []) =>
        oldTasks.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)),
      )
      invalidateAnalyticsAndActivity()
    }

    const onTaskDeleted = ({ taskId }: { taskId: string }) => {
      queryClient.setQueryData<Task[]>(queryKeys.tasks.byProject(projectId), (oldTasks = []) =>
        oldTasks.filter((t) => t.id !== taskId),
      )
      invalidateAnalyticsAndActivity()
    }
    const onAttachmentCreated = ({ taskId }: { taskId: string }) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attachments.byTask(taskId),
      })
    }

    const onAttachmentDeleted = ({ taskId }: { taskId: string }) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attachments.byTask(taskId),
      })
    }

    const onSubtaskChanged = ({ taskId }: { taskId: string }) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.subtasks.byTask(taskId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.byProject(projectId),
      })
      invalidateAnalyticsAndActivity()
    }

    const onDependencyUpdated = ({
      taskId,
      blockingTaskId,
    }: {
      taskId: string
      blockingTaskId: string
    }) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dependencies.byTask(taskId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dependencies.byTask(blockingTaskId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tasks.byProject(projectId),
      })
      invalidateAnalyticsAndActivity()
    }

    socket.on('task:attachment:created', onAttachmentCreated)
    socket.on('task:attachment:deleted', onAttachmentDeleted)
    socket.on('task:subtask_created', onSubtaskChanged)
    socket.on('task:subtask_updated', onSubtaskChanged)
    socket.on('task:subtask_deleted', onSubtaskChanged)
    socket.on('task:dependency_updated', onDependencyUpdated)
    socket.on('task:created', onTaskCreated)
    socket.on('task:updated', onTaskUpdated)
    socket.on('task:deleted', onTaskDeleted)

    return () => {
      socket.emit('project:leave', projectId)
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('task:created', onTaskCreated)
      socket.off('task:updated', onTaskUpdated)
      socket.off('task:deleted', onTaskDeleted)
      socket.off('task:attachment:created', onAttachmentCreated)
      socket.off('task:attachment:deleted', onAttachmentDeleted)
      socket.off('task:subtask_created', onSubtaskChanged)
      socket.off('task:subtask_updated', onSubtaskChanged)
      socket.off('task:subtask_deleted', onSubtaskChanged)
      socket.off('task:dependency_updated', onDependencyUpdated)
    }
  }, [projectId, workspaceId, queryClient])

  return { isConnected }
}
