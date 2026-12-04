import { useState } from 'react'

import { useSubtaskMutations, useSubtasks } from '../hooks/useSubtasks'
import type { Subtask } from '../types'

type TaskSubtasksSectionProps = {
  taskId: string
  projectId: string
}

export function TaskSubtasksSection({ taskId, projectId }: TaskSubtasksSectionProps) {
  const { data, isLoading } = useSubtasks(taskId)
  const { createSubtask, isCreating, updateSubtask, deleteSubtask } = useSubtaskMutations(
    taskId,
    projectId,
  )

  const [newTitle, setNewTitle] = useState('')
  const [hideCompleted, setHideCompleted] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  const subtasks = data?.subtasks ?? []
  const total = data?.summary.total ?? 0
  const completed = data?.summary.completed ?? 0
  const progressPercent = data?.summary.progressPercent ?? 0

  const visibleSubtasks = hideCompleted ? subtasks.filter((s) => !s.completed) : subtasks

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newTitle.trim()
    if (!trimmed) return

    setNewTitle('')
    await createSubtask({ title: trimmed })
  }

  const handleToggle = (subtask: Subtask) => {
    void updateSubtask({
      subtaskId: subtask.id,
      input: { completed: !subtask.completed },
    })
  }

  const startEditing = (subtask: Subtask) => {
    setEditingId(subtask.id)
    setEditingTitle(subtask.title)
  }

  const saveEdit = async (subtask: Subtask) => {
    const trimmed = editingTitle.trim()
    setEditingId(null)

    if (!trimmed || trimmed === subtask.title) {
      return
    }

    await updateSubtask({
      subtaskId: subtask.id,
      input: { title: trimmed },
    })
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
            <span>☑️</span>
            <span>Checklist</span>
          </h4>
          {total > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                completed === total
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              {completed} / {total} ({progressPercent}%)
            </span>
          )}
        </div>

        {completed > 0 && (
          <button
            type="button"
            onClick={() => setHideCompleted((prev) => !prev)}
            className="text-[11px] font-medium text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
          >
            {hideCompleted ? `Show completed (${completed})` : 'Hide completed'}
          </button>
        )}
      </div>

      {/* Progress Bar */}
      {total > 0 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              completed === total ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {/* Subtasks List */}
      {isLoading ? (
        <p className="text-xs text-gray-400 py-1">Loading checklist...</p>
      ) : (
        visibleSubtasks.length > 0 && (
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
            {visibleSubtasks.map((subtask) => {
              const isEditing = editingId === subtask.id

              return (
                <div
                  key={subtask.id}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 px-2.5 py-2 hover:border-gray-200 dark:hover:border-gray-700 transition"
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={subtask.completed}
                      onClick={() => handleToggle(subtask)}
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold transition cursor-pointer ${
                        subtask.completed
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:border-indigo-500'
                      }`}
                    >
                      {subtask.completed ? '✓' : ''}
                    </button>

                    {isEditing ? (
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onBlur={() => void saveEdit(subtask)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            void saveEdit(subtask)
                          } else if (e.key === 'Escape') {
                            setEditingId(null)
                          }
                        }}
                        autoFocus
                        className="w-full rounded border border-indigo-400 bg-white dark:bg-gray-900 px-2 py-0.5 text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden"
                      />
                    ) : (
                      <span
                        onClick={() => startEditing(subtask)}
                        title="Click to edit"
                        className={`text-xs flex-1 break-words cursor-text ${
                          subtask.completed
                            ? 'line-through text-gray-400 dark:text-gray-500'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {subtask.title}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void deleteSubtask(subtask.id)}
                    title="Delete subtask"
                    className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition text-xs px-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )
            })}
          </div>
        )
      )}

      {/* Quick Inline Add Form */}
      <form onSubmit={handleAddSubtask} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="+ Add checklist item..."
          maxLength={300}
          className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
        />
        {newTitle.trim() && (
          <button
            type="submit"
            disabled={isCreating}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer disabled:opacity-50"
          >
            {isCreating ? 'Adding...' : 'Add'}
          </button>
        )}
      </form>
    </div>
  )
}
