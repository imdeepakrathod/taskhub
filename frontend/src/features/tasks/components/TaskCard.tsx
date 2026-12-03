import { useState } from 'react'

import { LabelBadge } from '../../labels'
import type { Task, TaskPriority, TaskStatus } from '../types'
import { formatMinutes } from '../utils/timeTracking'
import { DueDateBadge } from './DueDateBadge'

const priorityStyles: Record<TaskPriority, string> = {
  LOW: 'bg-gray-100 text-gray-700 border-gray-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  URGENT: 'bg-red-50 text-red-700 border-red-200 font-semibold',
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

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('text/plain', task.id)
    e.dataTransfer.effectAllowed = 'move'
    setIsDragging(true)
  }

  const handleDragEnd = () => {
    setIsDragging(false)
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

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onClick(task)}
      className={`group rounded-lg border bg-white p-3.5 transition-all select-none cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'opacity-40 border-indigo-400 rotate-1 shadow-md scale-[0.98]'
          : 'border-gray-200 shadow-2xs hover:border-indigo-300 hover:shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-medium text-sm text-gray-900 leading-snug">{task.title}</h4>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(task.id)
          }}
          title="Delete task"
          className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 text-xs transition"
        >
          ✕
        </button>
      </div>

      {task.description && (
        <p className="mt-1.5 text-xs text-gray-500 line-clamp-2">{task.description}</p>
      )}

      {/* Attached Labels */}
      {task.taskLabels && task.taskLabels.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {task.taskLabels.map(({ label }) => (
            <LabelBadge key={label.id} name={label.name} color={label.color} />
          ))}
        </div>
      )}

      {/* Due Date Badge */}
      {task.dueDate && (
        <div className="mt-2">
          <DueDateBadge dueDate={task.dueDate} isDone={isDone} />
        </div>
      )}

      {/* Subtasks Checklist Progress */}
      {totalSubtasks > 0 && (
        <div className="mt-2.5 flex items-center gap-2 text-[11px]">
          <span
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium ${
              completedSubtasks === totalSubtasks
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            <span>☑️</span>
            <span>
              {completedSubtasks}/{totalSubtasks}
            </span>
          </span>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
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
        <div className="mt-2.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <span className="flex items-center gap-1 font-medium">
              <span>⏱️</span>
              <span>{formatMinutes(totalLogged)}</span>
              {task.estimatedMinutes && task.estimatedMinutes > 0 && (
                <span className="text-gray-400">/ {formatMinutes(task.estimatedMinutes)}</span>
              )}
            </span>
            {task.estimatedMinutes && task.estimatedMinutes > 0 && (
              <span
                className={`text-[10px] font-bold ${
                  totalLogged > task.estimatedMinutes
                    ? 'text-amber-600'
                    : totalLogged === task.estimatedMinutes
                      ? 'text-emerald-600'
                      : 'text-gray-400'
                }`}
              >
                {Math.round((totalLogged / task.estimatedMinutes) * 100)}%
              </span>
            )}
          </div>
          {task.estimatedMinutes && task.estimatedMinutes > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  totalLogged > task.estimatedMinutes
                    ? 'bg-amber-500'
                    : totalLogged === task.estimatedMinutes
                      ? 'bg-emerald-500'
                      : 'bg-indigo-600'
                }`}
                style={{
                  width: `${Math.min(100, Math.round((totalLogged / task.estimatedMinutes) * 100))}%`,
                }}
              />
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
              priorityStyles[task.priority]
            }`}
          >
            {task.priority.toLowerCase()}
          </span>

          {task.assignee && (
            <span
              title={`Assigned to ${task.assignee.name}`}
              className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[9px] font-bold text-indigo-700 border border-indigo-200"
            >
              {getInitials(task.assignee.name)}
            </span>
          )}
        </div>

        <select
          value={task.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation()
            onStatusChange(task.id, e.target.value as TaskStatus)
          }}
          className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] text-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="DONE">Done</option>
        </select>
      </div>
    </div>
  )
}
