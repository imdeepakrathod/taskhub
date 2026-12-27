import { useEffect, useRef, useState } from 'react'
import { ArrowRightLeft, Check, CheckSquare, Clock, ShieldAlert, Trash2 } from 'lucide-react'

import { LabelBadge } from '../../labels'
import type { Task, TaskPriority, TaskStatus } from '../types'
import { BOARD_STATUS_ORDER, formatTaskPriority, formatTaskStatus } from '../utils/taskLabels'
import { formatMinutes } from '../utils/timeTracking'
import { DueDateBadge } from './DueDateBadge'

const priorityStyles: Record<TaskPriority, string> = {
  LOW: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
  MEDIUM:
    'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
  URGENT:
    'bg-red-50 text-red-700 border-red-200 font-semibold dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

type TaskCardProps = {
  task: Task
  onStatusChange: (taskId: string, status: TaskStatus) => void
  onDelete: (taskId: string) => void
  onClick: (task: Task) => void
}

export function TaskCard({ task, onStatusChange, onDelete, onClick }: TaskCardProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [moveMenuOpen, setMoveMenuOpen] = useState(false)
  const moveMenuRef = useRef<HTMLDivElement>(null)
  const moveButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!moveMenuOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (moveMenuRef.current && !moveMenuRef.current.contains(event.target as Node)) {
        setMoveMenuOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMoveMenuOpen(false)
        moveButtonRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [moveMenuOpen])

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('text/plain', task.id)
    e.dataTransfer.effectAllowed = 'move'
    setMoveMenuOpen(false)
    setIsDragging(true)
  }

  const handleDragEnd = () => {
    setIsDragging(false)
  }

  const handleMoveMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    )
    if (items.length === 0) return

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(currentIndex + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(currentIndex - 1 + items.length) % items.length]?.focus()
    }
  }

  const isDone = task.status === 'DONE'
  const totalLogged = task.worklogs?.reduce((sum, w) => sum + w.durationMinutes, 0) ?? 0
  const hasTimeTracking =
    (task.estimatedMinutes !== undefined &&
      task.estimatedMinutes !== null &&
      task.estimatedMinutes > 0) ||
    totalLogged > 0
  const totalSubtasks = task.subtasks?.length ?? 0
  const completedSubtasks = task.subtasks?.filter((s) => s.completed).length ?? 0
  const activeBlockers = task.blockedBy?.filter((dep) => dep.blockingTask.status !== 'DONE') ?? []

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onClick(task)}
      className={`group rounded-xl border bg-white dark:bg-gray-900 p-4 transition-all select-none cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'opacity-40 border-indigo-400 dark:border-indigo-500 rotate-1 shadow-md scale-[0.98]'
          : 'border-gray-200 dark:border-gray-800 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 leading-snug">
          {task.title}
        </h4>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(task.id)
          }}
          title="Delete task"
          aria-label="Delete task"
          className="rounded p-1 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {task.description && (
        <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Attached Labels */}
      {task.taskLabels && task.taskLabels.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {task.taskLabels.map(({ label }) => (
            <LabelBadge key={label.id} name={label.name} color={label.color} />
          ))}
        </div>
      )}

      {/* Due Date Badge & Blocker Warning */}
      {(task.dueDate || (!isDone && activeBlockers.length > 0)) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {task.dueDate && <DueDateBadge dueDate={task.dueDate} isDone={isDone} />}
          {!isDone && activeBlockers.length > 0 && (
            <span
              title={`Blocked by: ${activeBlockers.map((b) => b.blockingTask.title).join(', ')}`}
              className="inline-flex items-center gap-1 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              <ShieldAlert className="h-3 w-3 shrink-0" />
              <span>Blocked ({activeBlockers.length})</span>
            </span>
          )}
        </div>
      )}

      {/* Subtasks Checklist Progress */}
      {totalSubtasks > 0 && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium ${
              completedSubtasks === totalSubtasks
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200'
            }`}
          >
            <CheckSquare className="h-3 w-3 shrink-0" />
            <span>
              {completedSubtasks}/{totalSubtasks}
            </span>
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                completedSubtasks === totalSubtasks ? 'bg-emerald-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${Math.round((completedSubtasks / totalSubtasks) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Time Tracking Progress Indicator */}
      {hasTimeTracking && (
        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300">
            <span className="inline-flex items-center gap-1 font-medium">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{formatMinutes(totalLogged)}</span>
              {task.estimatedMinutes && task.estimatedMinutes > 0 && (
                <span className="text-gray-600 dark:text-gray-400">
                  / {formatMinutes(task.estimatedMinutes)}
                </span>
              )}
            </span>
            {task.estimatedMinutes && task.estimatedMinutes > 0 && (
              <span
                className={`text-xs font-semibold ${
                  totalLogged > task.estimatedMinutes
                    ? 'text-amber-700 dark:text-amber-400'
                    : totalLogged === task.estimatedMinutes
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                {Math.round((totalLogged / task.estimatedMinutes) * 100)}%
              </span>
            )}
          </div>
          {task.estimatedMinutes && task.estimatedMinutes > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  totalLogged > task.estimatedMinutes
                    ? 'bg-amber-500'
                    : totalLogged === task.estimatedMinutes
                      ? 'bg-emerald-500'
                      : 'bg-indigo-600 dark:bg-indigo-500'
                }`}
                style={{
                  width: `${Math.min(100, Math.round((totalLogged / task.estimatedMinutes) * 100))}%`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Footer: Priority + Assignee + Accessible Move To Menu */}
      <div className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-gray-100 dark:border-gray-800 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              priorityStyles[task.priority]
            }`}
          >
            {formatTaskPriority(task.priority)}
          </span>

          {task.assignee && (
            <span
              title={`Assigned to ${task.assignee.name}`}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
            >
              {getInitials(task.assignee.name)}
            </span>
          )}
        </div>

        {/* Accessible "Move to" menu for keyboard and phone users */}
        <div className="relative" ref={moveMenuRef} onClick={(e) => e.stopPropagation()}>
          <button
            ref={moveButtonRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setMoveMenuOpen((prev) => !prev)
            }}
            aria-label="Move to"
            aria-haspopup="menu"
            aria-expanded={moveMenuOpen}
            className="inline-flex items-center gap-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-1 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 hover:border-indigo-200 dark:hover:border-indigo-700 transition cursor-pointer"
          >
            <ArrowRightLeft className="h-3 w-3 shrink-0" />
            <span>Move to</span>
          </button>

          {moveMenuOpen && (
            <div
              role="menu"
              aria-label={`Move ${task.title} to status`}
              onKeyDown={handleMoveMenuKeyDown}
              className="absolute right-0 bottom-full mb-1.5 w-44 z-30 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-1 shadow-xl"
            >
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                Move to
              </div>
              {BOARD_STATUS_ORDER.map((status) => {
                const isCurrent = task.status === status
                return (
                  <button
                    key={status}
                    type="button"
                    role="menuitem"
                    disabled={isCurrent}
                    onClick={() => {
                      setMoveMenuOpen(false)
                      if (!isCurrent) {
                        onStatusChange(task.id, status)
                      }
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                      isCurrent
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 font-semibold text-indigo-700 dark:text-indigo-300 cursor-default'
                        : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span>{formatTaskStatus(status)}</span>
                    {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
