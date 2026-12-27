import { CheckSquare, ClipboardList, ShieldAlert } from 'lucide-react'

import type { Member } from '../../members/types'
import { LabelBadge } from '../../labels'
import type { Task, TaskPriority, TaskStatus, UpdateTaskInput } from '../types'
import { formatTaskPriority, formatTaskStatus } from '../utils/taskLabels'
import { DueDateBadge } from './DueDateBadge'

const statusOptions: Record<TaskStatus, { label: string; color: string }> = {
  BACKLOG: {
    label: formatTaskStatus('BACKLOG'),
    color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
  TODO: {
    label: formatTaskStatus('TODO'),
    color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  IN_PROGRESS: {
    label: formatTaskStatus('IN_PROGRESS'),
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  },
  IN_REVIEW: {
    label: formatTaskStatus('IN_REVIEW'),
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  },
  DONE: {
    label: formatTaskStatus('DONE'),
    color: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300',
  },
}

const priorityOptions: Record<TaskPriority, { label: string; dot: string }> = {
  LOW: { label: formatTaskPriority('LOW'), dot: 'bg-gray-400' },
  MEDIUM: { label: formatTaskPriority('MEDIUM'), dot: 'bg-blue-500' },
  HIGH: { label: formatTaskPriority('HIGH'), dot: 'bg-orange-500' },
  URGENT: { label: formatTaskPriority('URGENT'), dot: 'bg-red-500' },
}

type TaskListViewProps = {
  tasks: Task[]
  members: Member[]
  onSelectTask: (task: Task) => void
  onUpdateTask: (taskId: string, input: UpdateTaskInput) => void
}

export function TaskListView({ tasks, members, onSelectTask, onUpdateTask }: TaskListViewProps) {
  if (tasks.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-center p-6">
        <ClipboardList className="h-8 w-8 text-gray-500 dark:text-gray-400 mb-2" />
        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">No tasks found</p>
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
          Try adjusting your filters or create a new task.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          {/* Table Header */}
          <thead className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            <tr>
              <th className="py-3 px-4">Task Title</th>
              <th className="py-3 px-3 w-36">Status</th>
              <th className="py-3 px-3 w-32">Priority</th>
              <th className="py-3 px-3 w-40">Assignee</th>
              <th className="py-3 px-3 w-32">Due Date</th>
              <th className="py-3 px-3">Labels</th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {tasks.map((task) => (
              <tr
                key={task.id}
                className="group hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition cursor-pointer"
                onClick={() => onSelectTask(task)}
              >
                {/* Title */}
                <td className="py-3 px-4 font-medium text-gray-900 dark:text-gray-100 max-w-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate hover:text-indigo-600 dark:hover:text-indigo-400 transition">
                      {task.title}
                    </span>
                    {task.status !== 'DONE' &&
                      task.blockedBy &&
                      task.blockedBy.some((dep) => dep.blockingTask.status !== 'DONE') && (
                        <span
                          title={`Blocked by ${task.blockedBy
                            .filter((d) => d.blockingTask.status !== 'DONE')
                            .map((d) => d.blockingTask.title)
                            .join(', ')}`}
                          className="shrink-0 inline-flex items-center gap-1 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-1.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
                        >
                          <ShieldAlert className="h-3 w-3" />
                          <span>Blocked</span>
                        </span>
                      )}
                    {task.subtasks && task.subtasks.length > 0 && (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold ${
                          task.subtasks.filter((s) => s.completed).length === task.subtasks.length
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200'
                        }`}
                      >
                        <CheckSquare className="h-3 w-3" />
                        <span>
                          {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                        </span>
                      </span>
                    )}
                  </div>
                </td>

                {/* Status Dropdown */}
                <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={task.status}
                    onChange={(e) =>
                      onUpdateTask(task.id, { status: e.target.value as TaskStatus })
                    }
                    className={`rounded-md border border-transparent px-2 py-1 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                      statusOptions[task.status].color
                    }`}
                  >
                    {Object.entries(statusOptions).map(([key, opt]) => (
                      <option
                        key={key}
                        value={key}
                        className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-normal"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>

                {/* Priority Dropdown */}
                <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${priorityOptions[task.priority].dot}`}
                    />
                    <select
                      value={task.priority}
                      onChange={(e) =>
                        onUpdateTask(task.id, { priority: e.target.value as TaskPriority })
                      }
                      className="rounded border border-gray-200 dark:border-gray-700 bg-transparent dark:bg-gray-900 px-1.5 py-0.5 text-xs text-gray-700 dark:text-gray-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {Object.entries(priorityOptions).map(([key, opt]) => (
                        <option key={key} value={key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>

                {/* Assignee */}
                <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={task.assigneeId ?? ''}
                    onChange={(e) => onUpdateTask(task.id, { assigneeId: e.target.value || null })}
                    className="max-w-[140px] truncate rounded border border-gray-200 dark:border-gray-700 bg-transparent dark:bg-gray-900 px-1.5 py-0.5 text-xs text-gray-700 dark:text-gray-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.user.id} value={m.user.id}>
                        {m.user.name}
                      </option>
                    ))}
                  </select>
                </td>

                {/* Due Date */}
                <td className="py-2.5 px-3">
                  {task.dueDate ? (
                    <DueDateBadge dueDate={task.dueDate} isDone={task.status === 'DONE'} />
                  ) : (
                    <span className="text-gray-300 dark:text-gray-600 italic text-[11px]">
                      No date
                    </span>
                  )}
                </td>

                {/* Labels */}
                <td className="py-2.5 px-3">
                  <div className="flex flex-wrap gap-1">
                    {task.taskLabels && task.taskLabels.length > 0 ? (
                      task.taskLabels
                        .slice(0, 2)
                        .map(({ label }) => (
                          <LabelBadge key={label.id} name={label.name} color={label.color} />
                        ))
                    ) : (
                      <span className="text-gray-300 dark:text-gray-600 text-[11px]">—</span>
                    )}
                    {task.taskLabels && task.taskLabels.length > 2 && (
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">
                        +{task.taskLabels.length - 2}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
