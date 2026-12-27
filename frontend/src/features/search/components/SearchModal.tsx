import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Folder, Search } from 'lucide-react'

import type { Project } from '../../projects/types'
import { formatTaskStatus } from '../../tasks/utils/taskLabels'
import { useSearch } from '../hooks/useSearch'
import type { SearchProjectResult, SearchTaskResult } from '../types'

type SearchModalProps = {
  isOpen: boolean
  workspaceId: string
  onClose: () => void
  onSelectProject: (project: Project) => void
  onSelectTask?: (task: SearchTaskResult) => void
}

const statusBadgeColors = {
  TODO: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  IN_REVIEW: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  DONE: 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300',
  BACKLOG: 'bg-gray-50 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
}

export function SearchModal({
  isOpen,
  workspaceId,
  onClose,
  onSelectProject,
  onSelectTask,
}: SearchModalProps) {
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const { data, isLoading } = useSearch(workspaceId, input)

  // Focus input automatically on open
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50)

      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setInput('')
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleClose = () => {
    setInput('')
    onClose()
  }

  const handleProjectClick = (proj: SearchProjectResult) => {
    onSelectProject({
      id: proj.id,
      name: proj.name,
      description: proj.description,
      workspaceId,
      createdById: '',
      createdAt: '',
      updatedAt: '',
    })
    handleClose()
  }

  const handleTaskClick = (task: SearchTaskResult) => {
    if (onSelectTask) {
      onSelectTask(task)
    } else {
      onSelectProject({
        id: task.projectId,
        name: task.project.name,
        description: null,
        workspaceId,
        createdById: '',
        createdAt: '',
        updatedAt: '',
      })
    }
    handleClose()
  }

  const hasResults =
    (data?.tasks && data.tasks.length > 0) || (data?.projects && data.projects.length > 0)

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/50 backdrop-blur-xs p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white dark:bg-gray-900 shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50">
          <Search className="h-4 w-4 text-gray-500 dark:text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search tasks, projects... (Type to search)"
            className="flex-1 bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none"
          />
          <kbd className="rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-0.5 text-[11px] font-semibold text-gray-600 dark:text-gray-300 shadow-2xs">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2">
          {isLoading && (
            <p className="p-4 text-xs text-gray-600 dark:text-gray-300 text-center">Searching...</p>
          )}

          {!isLoading && input.trim() && !hasResults && (
            <p className="p-6 text-xs text-gray-600 dark:text-gray-300 text-center">
              No tasks or projects found matching &quot;{input}&quot;
            </p>
          )}

          {!input.trim() && (
            <div className="p-8 text-center text-xs text-gray-600 dark:text-gray-300">
              Type keywords to search across all tasks and projects in this workspace.
            </div>
          )}

          {/* Projects Results */}
          {data?.projects && data.projects.length > 0 && (
            <div className="mb-3">
              <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Projects
              </span>
              <div className="space-y-1">
                {data.projects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => handleProjectClick(proj)}
                    className="flex w-full items-center justify-between rounded-lg p-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Folder className="h-4 w-4 text-gray-500 dark:text-gray-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          {proj.name}
                        </p>
                        {proj.description && (
                          <p className="text-xs text-gray-600 dark:text-gray-300 truncate">
                            {proj.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                      Open <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tasks Results */}
          {data?.tasks && data.tasks.length > 0 && (
            <div>
              <span className="block px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Tasks
              </span>
              <div className="space-y-1">
                {data.tasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => handleTaskClick(task)}
                    className="flex w-full items-center justify-between rounded-lg p-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition group cursor-pointer"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                        {task.title}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                        in{' '}
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {task.project.name}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
                        statusBadgeColors[task.status]
                      }`}
                    >
                      {formatTaskStatus(task.status)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
