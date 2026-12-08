import { useMemo, useState } from 'react'
import type { AxiosError } from 'axios'

import { useDependencies, useDependencyMutations } from '../hooks/useDependencies'
import type { Task, TaskDependencyItem, TaskStatus } from '../types'

type TaskDependenciesSectionProps = {
  taskId: string
  projectId: string
  projectTasks: Task[]
  onSelectTaskId?: (taskId: string) => void
}

const statusPillStyles: Record<TaskStatus, string> = {
  BACKLOG: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  TODO: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  IN_REVIEW: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  DONE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  const axiosError = error as AxiosError<{ error?: { message?: string } }>
  return axiosError?.response?.data?.error?.message ?? fallback
}

type DependencyListProps = {
  items: TaskDependencyItem[]
  emptyText: string
  onJumpToTask?: (taskId: string) => void
  onRemove?: (blockingTaskId: string) => void
}

function DependencyList({ items, emptyText, onJumpToTask, onRemove }: DependencyListProps) {
  if (items.length === 0) {
    return <p className="text-xs text-gray-400 dark:text-gray-500 italic">{emptyText}</p>
  }

  return (
    <div className="space-y-1.5">
      {items.map((item) => {
        const isDone = item.task.status === 'DONE'

        return (
          <div
            key={item.dependencyId}
            className="group flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 px-2.5 py-2 hover:border-indigo-300 dark:hover:border-indigo-700 transition"
          >
            <button
              type="button"
              onClick={() => onJumpToTask?.(item.task.id)}
              title="Open linked task"
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  statusPillStyles[item.task.status]
                }`}
              >
                {item.task.status.replace('_', ' ')}
              </span>
              <span
                className={`truncate text-xs font-medium hover:text-indigo-600 dark:hover:text-indigo-400 ${
                  isDone
                    ? 'line-through text-gray-400 dark:text-gray-500'
                    : 'text-gray-800 dark:text-gray-200'
                }`}
              >
                {item.task.title}
              </span>
            </button>

            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.task.id)}
                title="Remove dependency"
                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition text-xs px-1 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function TaskDependenciesSection({
  taskId,
  projectId,
  projectTasks,
  onSelectTaskId,
}: TaskDependenciesSectionProps) {
  const { data, isLoading } = useDependencies(taskId)
  const { addDependency, isAdding, removeDependency } = useDependencyMutations(taskId, projectId)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const blockedBy = useMemo(() => data?.blockedBy ?? [], [data])
  const blocking = useMemo(() => data?.blocking ?? [], [data])

  const activeBlockersCount = blockedBy.filter((item) => item.task.status !== 'DONE').length

  const candidateTasks = useMemo(() => {
    const existingBlockerIds = new Set(blockedBy.map((item) => item.task.id))
    return projectTasks.filter((t) => t.id !== taskId && !existingBlockerIds.has(t.id))
  }, [projectTasks, blockedBy, taskId])

  const handleAddBlocker = async (blockingTaskId: string) => {
    if (!blockingTaskId) return
    setErrorMsg(null)
    try {
      await addDependency(blockingTaskId)
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Could not link dependency'))
    }
  }

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
          <span>🔗</span>
          <span>Dependencies</span>
        </h4>

        {activeBlockersCount > 0 ? (
          <span className="rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
            ⛔ Blocked by {activeBlockersCount} task{activeBlockersCount === 1 ? '' : 's'}
          </span>
        ) : blockedBy.length > 0 ? (
          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            ✓ Blockers resolved
          </span>
        ) : null}
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 p-2.5 text-xs text-red-700 dark:text-red-300">
          ⚠️ {errorMsg}
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-gray-400">Loading dependencies...</p>
      ) : (
        <div className="space-y-4">
          {/* Blocked By (Upstream Prerequisites) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Blocked By ({blockedBy.length})
              </span>

              {candidateTasks.length > 0 && (
                <select
                  disabled={isAdding}
                  value=""
                  onChange={(e) => void handleAddBlocker(e.target.value)}
                  className="max-w-[200px] rounded-md border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-1 text-[11px] font-medium text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                >
                  <option value="" disabled>
                    {isAdding ? 'Linking...' : '+ Add blocker task'}
                  </option>
                  {candidateTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <DependencyList
              items={blockedBy}
              emptyText="No blocking prerequisites."
              onJumpToTask={onSelectTaskId}
              onRemove={(blockingTaskId) => {
                setErrorMsg(null)
                void removeDependency(blockingTaskId)
              }}
            />
          </div>

          {/* Blocks (Downstream Tasks) */}
          {blocking.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Blocking ({blocking.length})
              </span>

              <DependencyList items={blocking} emptyText="" onJumpToTask={onSelectTaskId} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
