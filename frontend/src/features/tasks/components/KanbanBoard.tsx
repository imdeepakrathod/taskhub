import { Suspense, lazy, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Clock,
  Columns3,
  List,
  Plus,
  Search,
  X,
} from 'lucide-react'

import { ManageLabelsModal } from '../../labels/components/ManageLabelsModal'
import { useLabels } from '../../labels/hooks/useLabels'
import { useMembers } from '../../members/hooks/useMembers'
import { ProjectSettingsModal } from '../../projects/components/ProjectSettingsModal'
import { useProjectSocket } from '../hooks/useProjectSocket'
import { useTaskMutations } from '../hooks/useTaskMutations'
import { useTasks } from '../hooks/useTasks'
import type { TaskPriority, TaskStatus } from '../types'
import { formatDueDate } from '../utils/dateUtils'
import { BoardMoreMenu } from './BoardMoreMenu'
import { CreateTaskModal } from './CreateTaskModal'
import { TaskCard } from './TaskCard'

const ProjectAnalyticsView = lazy(() =>
  import('../../projects/components/ProjectAnalyticsView').then((m) => ({
    default: m.ProjectAnalyticsView,
  })),
)
const ActivityTimeline = lazy(() =>
  import('../../activity/components/ActivityTimeline').then((m) => ({
    default: m.ActivityTimeline,
  })),
)
const TaskDetailPanel = lazy(() =>
  import('./TaskDetailPanel').then((m) => ({ default: m.TaskDetailPanel })),
)
const TaskListView = lazy(() => import('./TaskListView').then((m) => ({ default: m.TaskListView })))
const TaskCalendarView = lazy(() =>
  import('./TaskCalendarView').then((m) => ({ default: m.TaskCalendarView })),
)

const COLUMNS: { id: TaskStatus; label: string; dotColor: string }[] = [
  { id: 'TODO', label: 'To do', dotColor: 'bg-gray-400' },
  { id: 'IN_PROGRESS', label: 'In progress', dotColor: 'bg-blue-500' },
  { id: 'IN_REVIEW', label: 'In review', dotColor: 'bg-purple-500' },
  { id: 'DONE', label: 'Done', dotColor: 'bg-emerald-500' },
]

type KanbanBoardProps = {
  projectId: string
  projectName: string
  workspaceId: string
  onBack: () => void
}

export function KanbanBoard({ projectId, projectName, workspaceId, onBack }: KanbanBoardProps) {
  const { data: tasks = [], isLoading, error } = useTasks(projectId)
  const { data: members = [] } = useMembers(workspaceId)
  const { data: labels = [] } = useLabels(workspaceId)
  const { createTask, updateTask, deleteTask } = useTaskMutations(projectId)
  const [searchParams, setSearchParams] = useSearchParams()

  // Real-Time WebSocket Hook
  const { isConnected } = useProjectSocket(projectId, workspaceId)

  type BoardTab = 'board' | 'analytics' | 'activity'
  type ActiveView = 'board' | 'list' | 'calendar'

  const rawTab = searchParams.get('tab')
  const activeTab: BoardTab = rawTab === 'analytics' || rawTab === 'activity' ? rawTab : 'board'

  const rawView = searchParams.get('view')
  const activeView: ActiveView = rawView === 'list' || rawView === 'calendar' ? rawView : 'board'

  const selectedTaskId = searchParams.get('task')
  const activeTask = selectedTaskId ? (tasks.find((t) => t.id === selectedTaskId) ?? null) : null

  const setUrlTabAndView = (nextTab: BoardTab, nextView?: ActiveView) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (nextTab === 'board') {
        next.delete('tab')
      } else {
        next.set('tab', nextTab)
      }
      if (nextView) {
        if (nextView === 'board') {
          next.delete('view')
        } else {
          next.set('view', nextView)
        }
      }
      return next
    })
  }

  const selectTaskInUrl = (taskId: string | null, replace = false) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (taskId) {
          next.set('task', taskId)
        } else {
          next.delete('task')
        }
        return next
      },
      { replace },
    )
  }

  // Filters state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | 'ALL'>('ALL')
  const [selectedAssignee, setSelectedAssignee] = useState<string>('ALL')
  const [selectedLabel, setSelectedLabel] = useState<string>('ALL')
  const [selectedDueDate, setSelectedDueDate] = useState<string>('ALL')

  const [settingsModalOpen, setSettingsModalOpen] = useState(false)
  const [currentProjectName, setCurrentProjectName] = useState(projectName)

  // Drag and Drop active column state
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [labelsModalOpen, setLabelsModalOpen] = useState(false)
  const [targetColumn, setTargetColumn] = useState<TaskStatus>('TODO')

  // Client-side filtering
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const matchTitle = task.title.toLowerCase().includes(query)
        const matchDesc = task.description?.toLowerCase().includes(query) ?? false

        if (!matchTitle && !matchDesc) return false
      }

      if (selectedPriority !== 'ALL' && task.priority !== selectedPriority) {
        return false
      }

      if (selectedAssignee === 'UNASSIGNED') {
        if (task.assigneeId !== null) return false
      } else if (selectedAssignee !== 'ALL') {
        if (task.assigneeId !== selectedAssignee) return false
      }

      if (selectedLabel !== 'ALL') {
        const hasLabel = task.taskLabels?.some((tl) => tl.label.id === selectedLabel)
        if (!hasLabel) return false
      }

      // Due Date filtering
      if (selectedDueDate === 'OVERDUE') {
        if (!task.dueDate || task.status === 'DONE') return false
        const { status } = formatDueDate(task.dueDate)
        if (status !== 'overdue') return false
      } else if (selectedDueDate === 'TODAY_TOMORROW') {
        if (!task.dueDate) return false
        const { status } = formatDueDate(task.dueDate)
        if (status !== 'today' && status !== 'tomorrow') return false
      } else if (selectedDueDate === 'HAS_DUE_DATE') {
        if (!task.dueDate) return false
      } else if (selectedDueDate === 'NO_DUE_DATE') {
        if (task.dueDate) return false
      }

      return true
    })
  }, [tasks, searchQuery, selectedPriority, selectedAssignee, selectedLabel, selectedDueDate])

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedPriority !== 'ALL' ||
    selectedAssignee !== 'ALL' ||
    selectedLabel !== 'ALL' ||
    selectedDueDate !== 'ALL'

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedPriority('ALL')
    setSelectedAssignee('ALL')
    setSelectedLabel('ALL')
    setSelectedDueDate('ALL')
  }

  const openCreateForColumn = (status: TaskStatus) => {
    setTargetColumn(status)
    setModalOpen(true)
  }

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    void updateTask({ taskId, input: { status } })
  }

  const handleDelete = (taskId: string) => {
    if (selectedTaskId === taskId) {
      selectTaskInUrl(null, true)
    }
    void deleteTask(taskId)
  }

  const handleColumnDragOver = (e: React.DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverColumn !== status) {
      setDragOverColumn(status)
    }
  }

  const handleColumnDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOverColumn(null)
    }
  }

  const handleColumnDrop = (e: React.DragEvent<HTMLDivElement>, targetStatus: TaskStatus) => {
    e.preventDefault()
    setDragOverColumn(null)

    const taskId = e.dataTransfer.getData('text/plain')
    if (!taskId) return

    const targetTask = tasks.find((t) => t.id === taskId)
    if (targetTask && targetTask.status !== targetStatus) {
      void updateTask({ taskId, input: { status: targetStatus } })
    }
  }

  return (
    <div className="space-y-5">
      {/* Ordered Project Toolbar */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between border-b border-gray-200 dark:border-gray-800 pb-4">
        {/* Left: Back, Title, Live badge */}
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 shadow-2xs transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Projects</span>
          </button>

          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 truncate">
            {currentProjectName}
          </h2>

          {isConnected ? (
            <span
              title="Real-time WebSockets connected"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live</span>
            </span>
          ) : (
            <span
              title="Connecting to real-time server..."
              className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:text-gray-300 shrink-0"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gray-400 dark:bg-gray-500" />
              <span>Connecting</span>
            </span>
          )}
        </div>

        {/* Center/Right: View Switcher + Actions ("Add task" primary, "More" menu) */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
          {/* Unified View Switcher */}
          <div className="flex flex-wrap items-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setUrlTabAndView('board', 'board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                activeTab === 'board' && activeView === 'board'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setUrlTabAndView('board', 'list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                activeTab === 'board' && activeView === 'list'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setUrlTabAndView('board', 'calendar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                activeTab === 'board' && activeView === 'calendar'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Calendar</span>
            </button>

            <span className="mx-1 h-4 w-px bg-gray-200 dark:bg-gray-700 hidden sm:inline-block" />

            <button
              type="button"
              onClick={() => setUrlTabAndView('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                activeTab === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Analytics</span>
            </button>
            <button
              type="button"
              onClick={() => setUrlTabAndView('activity')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                activeTab === 'activity'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Activity</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <BoardMoreMenu
              tasks={filteredTasks}
              allTasks={tasks}
              projectName={currentProjectName}
              onOpenLabels={() => setLabelsModalOpen(true)}
              onOpenSettings={() => setSettingsModalOpen(true)}
            />

            <button
              type="button"
              onClick={() => openCreateForColumn('TODO')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add task</span>
            </button>
          </div>
        </div>
      </div>

      {selectedTaskId && !isLoading && !error && !activeTask && (
        <div className="flex items-center justify-between rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span>
            The linked task could not be found in this project (it may have been deleted).
          </span>
          <button
            type="button"
            onClick={() => selectTaskInUrl(null, true)}
            className="font-semibold underline cursor-pointer ml-4 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Render Active View Tab */}
      {activeTab === 'analytics' && (
        <Suspense
          fallback={
            <p className="text-sm text-gray-600 dark:text-gray-300 py-8">Loading analytics...</p>
          }
        >
          <ProjectAnalyticsView
            workspaceId={workspaceId}
            projectId={projectId}
            projectName={currentProjectName}
          />
        </Suspense>
      )}

      {activeTab === 'activity' && (
        <Suspense
          fallback={
            <p className="text-sm text-gray-600 dark:text-gray-300 py-8">Loading activity...</p>
          }
        >
          <ActivityTimeline
            projectId={projectId}
            projectName={currentProjectName}
            onSelectTask={(taskId) => selectTaskInUrl(taskId)}
          />
        </Suspense>
      )}

      {activeTab === 'board' && (
        <>
          {/* Responsive Filter Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 lg:flex lg:flex-wrap items-center gap-2.5 flex-1">
              <div className="relative sm:col-span-2 md:col-span-1 lg:min-w-[200px] lg:max-w-xs lg:flex-1">
                <Search className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 pl-8 pr-7 py-2 text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-gray-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as TaskPriority | 'ALL')}
                className="w-full lg:w-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-medium text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <select
                value={selectedAssignee}
                onChange={(e) => setSelectedAssignee(e.target.value)}
                className="w-full lg:w-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-medium text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="ALL">All Assignees</option>
                <option value="UNASSIGNED">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedLabel}
                onChange={(e) => setSelectedLabel(e.target.value)}
                className="w-full lg:w-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-medium text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="ALL">All Labels</option>
                {labels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedDueDate}
                onChange={(e) => setSelectedDueDate(e.target.value)}
                className="w-full lg:w-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-medium text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="ALL">All Due Dates</option>
                <option value="OVERDUE">Overdue</option>
                <option value="TODAY_TOMORROW">Due today / tomorrow</option>
                <option value="HAS_DUE_DATE">Has due date</option>
                <option value="NO_DUE_DATE">No due date</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition cursor-pointer justify-self-start"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="text-xs text-gray-600 dark:text-gray-300 font-medium shrink-0">
              Showing {filteredTasks.length} of {tasks.length} tasks
            </div>
          </div>

          {isLoading && (
            <p className="text-sm text-gray-600 dark:text-gray-300">Loading board tasks...</p>
          )}
          {error && <p className="text-sm text-red-600 dark:text-red-400">Failed to load tasks.</p>}

          {/* View Container: Board vs List vs Calendar */}
          {activeView === 'board' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {COLUMNS.map((col) => {
                const colTasks = filteredTasks.filter((t) => t.status === col.id)
                const isOverThisColumn = dragOverColumn === col.id

                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => handleColumnDragOver(e, col.id)}
                    onDragLeave={handleColumnDragLeave}
                    onDrop={(e) => handleColumnDrop(e, col.id)}
                    className={`flex flex-col rounded-xl border p-3.5 transition-colors ${
                      isOverThisColumn
                        ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 ring-2 ring-indigo-200/70 dark:ring-indigo-800/50'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-100/70 dark:bg-gray-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1 pb-3">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${col.dotColor}`} />
                        <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                          {col.label}
                        </span>
                        <span className="rounded-full bg-gray-200 dark:bg-gray-800 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
                          {colTasks.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCreateForColumn(col.id)}
                        title={`Add task to ${col.label}`}
                        aria-label={`Add task to ${col.label}`}
                        className="rounded-md p-1 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 space-y-3 min-h-[160px] md:min-h-[320px]">
                      {colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onStatusChange={handleStatusChange}
                          onDelete={handleDelete}
                          onClick={(clickedTask) => selectTaskInUrl(clickedTask.id)}
                        />
                      ))}

                      {isOverThisColumn && (
                        <div className="rounded-lg border-2 border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/60 dark:bg-indigo-950/50 p-3 text-center text-xs font-medium text-indigo-700 dark:text-indigo-300">
                          Drop to move to {col.label}
                        </div>
                      )}

                      {colTasks.length === 0 && !isOverThisColumn && (
                        <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-gray-300 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400">
                          {hasActiveFilters ? 'No matching tasks' : 'No tasks'}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {activeView === 'list' && (
            <Suspense
              fallback={
                <p className="text-sm text-gray-600 dark:text-gray-300 py-8">
                  Loading list view...
                </p>
              }
            >
              <TaskListView
                tasks={filteredTasks}
                members={members}
                onSelectTask={(clickedTask) => selectTaskInUrl(clickedTask.id)}
                onUpdateTask={(taskId, input) => {
                  void updateTask({ taskId, input })
                }}
              />
            </Suspense>
          )}

          {activeView === 'calendar' && (
            <Suspense
              fallback={
                <p className="text-sm text-gray-600 dark:text-gray-300 py-8">
                  Loading calendar view...
                </p>
              }
            >
              <TaskCalendarView
                tasks={filteredTasks}
                onSelectTask={(clickedTask) => selectTaskInUrl(clickedTask.id)}
              />
            </Suspense>
          )}
        </>
      )}

      <CreateTaskModal
        isOpen={modalOpen}
        defaultStatus={targetColumn}
        members={members}
        onClose={() => setModalOpen(false)}
        onSubmitTask={async (data) => {
          await createTask(data)
        }}
      />

      <ManageLabelsModal
        isOpen={labelsModalOpen}
        workspaceId={workspaceId}
        onClose={() => setLabelsModalOpen(false)}
      />

      {activeTask && (
        <Suspense fallback={null}>
          <TaskDetailPanel
            task={activeTask}
            projectId={projectId}
            workspaceId={workspaceId}
            members={members}
            projectTasks={tasks}
            onSelectTaskId={(nextId) => selectTaskInUrl(nextId)}
            onClose={() => selectTaskInUrl(null)}
          />
        </Suspense>
      )}

      <ProjectSettingsModal
        isOpen={settingsModalOpen}
        workspaceId={workspaceId}
        projectId={projectId}
        projectName={currentProjectName}
        onClose={() => setSettingsModalOpen(false)}
        onRenamed={(newName) => setCurrentProjectName(newName)}
        onDeleted={onBack}
      />
    </div>
  )
}
