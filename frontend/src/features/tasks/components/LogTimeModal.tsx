import { useState } from 'react'

import { formatMinutes, parseTimeToMinutes } from '../utils/timeTracking'

type LogTimeModalProps = {
  isOpen: boolean
  onClose: () => void
  taskTitle: string
  onSubmit: (data: {
    durationMinutes: number
    description?: string
    loggedAt?: string
  }) => Promise<void>
  isLoading?: boolean
}

export function LogTimeModal({
  isOpen,
  onClose,
  taskTitle,
  onSubmit,
  isLoading = false,
}: LogTimeModalProps) {
  const [timeInput, setTimeInput] = useState('')
  const [description, setDescription] = useState('')
  const [loggedDate, setLoggedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const parsedMinutes = parseTimeToMinutes(timeInput)

  const handlePresetClick = (presetText: string) => {
    setTimeInput(presetText)
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!parsedMinutes || parsedMinutes <= 0) {
      setError('Please enter a valid duration (e.g., 1h 30m, 45m, 2h)')
      return
    }

    try {
      setError(null)
      await onSubmit({
        durationMinutes: parsedMinutes,
        description: description.trim() || undefined,
        loggedAt: loggedDate ? new Date(loggedDate).toISOString() : undefined,
      })
      setTimeInput('')
      setDescription('')
      onClose()
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to log time'
      setError(errorMsg)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 p-6 shadow-xl border border-gray-100 dark:border-gray-800 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <span>⏱️</span>
              <span>Log Time</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[280px]">
              {taskTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-gray-200 transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Time Spent Input */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Time Spent <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={timeInput}
              onChange={(e) => {
                setTimeInput(e.target.value)
                setError(null)
              }}
              placeholder="e.g. 1h 30m, 45m, 2h"
              autoFocus
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />

            {/* Quick Preset Pills */}
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-[11px] text-gray-400">Quick add:</span>
              {['30m', '1h', '2h', '4h'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 transition cursor-pointer"
                >
                  +{preset}
                </button>
              ))}
            </div>

            {/* Live Parsing Preview */}
            {parsedMinutes !== null && (
              <p className="mt-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>✓</span>
                <span>
                  Will log: {formatMinutes(parsedMinutes)} ({parsedMinutes} mins)
                </span>
              </p>
            )}
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Date Logged
            </label>
            <input
              type="date"
              value={loggedDate}
              onChange={(e) => setLoggedDate(e.target.value)}
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Work Description <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="What did you work on? (e.g., debugged API response, wrote tests)"
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 resize-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 p-2.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !parsedMinutes}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Logging...' : 'Save Worklog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
