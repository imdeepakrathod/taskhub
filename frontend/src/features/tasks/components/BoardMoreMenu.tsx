import { useEffect, useRef, useState } from 'react'
import { Download, FileJson, FileSpreadsheet, MoreHorizontal, Settings, Tag } from 'lucide-react'

import type { Task } from '../types'
import { exportTasksToCSV, exportTasksToJSON } from '../utils/exportTasks'

type BoardMoreMenuProps = {
  tasks: Task[]
  allTasks: Task[]
  projectName: string
  onOpenLabels: () => void
  onOpenSettings: () => void
}

export function BoardMoreMenu({
  tasks,
  allTasks,
  projectName,
  onOpenLabels,
  onOpenSettings,
}: BoardMoreMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [exportScope, setExportScope] = useState<'filtered' | 'all'>('filtered')
  const menuRef = useRef<HTMLDivElement>(null)

  const hasFilterActive = tasks.length !== allTasks.length
  const targetTasks = hasFilterActive && exportScope === 'filtered' ? tasks : allTasks

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleExportCSV = () => {
    exportTasksToCSV(targetTasks, projectName)
    setIsOpen(false)
  }

  const handleExportJSON = () => {
    exportTasksToJSON(targetTasks, projectName)
    setIsOpen(false)
  }

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60 shadow-2xs transition cursor-pointer"
      >
        <MoreHorizontal className="h-4 w-4" />
        <span>More</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1.5 w-64 z-30 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 shadow-xl"
        >
          {/* Project actions */}
          <div className="space-y-0.5 pb-2 border-b border-gray-100 dark:border-gray-800">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onOpenLabels()
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              <Tag className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              <span>Manage labels</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onOpenSettings()
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              <Settings className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              <span>Project settings</span>
            </button>
          </div>

          {/* Export section */}
          <div className="pt-2 space-y-1.5">
            <div className="flex items-center justify-between px-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                <Download className="h-3.5 w-3.5" />
                <span>Export ({targetTasks.length})</span>
              </span>
            </div>

            {hasFilterActive && (
              <div className="px-1">
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 dark:bg-gray-800 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setExportScope('filtered')}
                    className={`rounded py-1 font-semibold transition cursor-pointer ${
                      exportScope === 'filtered'
                        ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    Filtered ({tasks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportScope('all')}
                    className={`rounded py-1 font-semibold transition cursor-pointer ${
                      exportScope === 'all'
                        ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    All ({allTasks.length})
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={handleExportCSV}
              disabled={targetTasks.length === 0}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Export CSV</span>
              </span>
              <span className="text-xs font-mono text-gray-600 dark:text-gray-400">.csv</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleExportJSON}
              disabled={targetTasks.length === 0}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <FileJson className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>Export JSON</span>
              </span>
              <span className="text-xs font-mono text-gray-600 dark:text-gray-400">.json</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
