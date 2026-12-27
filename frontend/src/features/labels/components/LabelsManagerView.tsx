import { useMemo, useState } from 'react'
import type { AxiosError } from 'axios'

import { formatDisplayDate } from '../../../lib/date'
import { PRESET_LABEL_COLORS } from '../constants'
import { useLabelMutations } from '../hooks/useLabelMutations'
import { useLabels } from '../hooks/useLabels'
import type { Label } from '../types'
import { LabelBadge } from './LabelBadge'

type LabelsManagerViewProps = {
  workspaceId: string
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  const axiosError = error as AxiosError<{ error?: { message?: string } }>
  return axiosError?.response?.data?.error?.message ?? fallback
}

type ColorPickerBarProps = {
  selectedColor: string
  onSelectColor: (color: string) => void
  compact?: boolean
}

function ColorPickerBar({ selectedColor, onSelectColor, compact = false }: ColorPickerBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {PRESET_LABEL_COLORS.map((preset) => {
        const isSelected = selectedColor.toUpperCase() === preset.toUpperCase()
        return (
          <button
            key={preset}
            type="button"
            onClick={() => onSelectColor(preset)}
            title={preset}
            className={`${compact ? 'h-5 w-5' : 'h-6 w-6'} rounded-full border-2 transition cursor-pointer ${
              isSelected
                ? 'border-gray-900 dark:border-white scale-110 shadow-xs'
                : 'border-transparent hover:scale-105'
            }`}
            style={{ backgroundColor: preset }}
          />
        )
      })}

      {/* Custom Hex Color Picker */}
      <label
        title="Pick custom color"
        className={`relative flex ${compact ? 'h-5 w-5' : 'h-6 w-6'} items-center justify-center rounded-full border border-dashed border-gray-300 dark:border-gray-600 cursor-pointer hover:border-indigo-500 transition overflow-hidden`}
      >
        <input
          type="color"
          value={selectedColor}
          onChange={(e) => onSelectColor(e.target.value.toUpperCase())}
          className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
        />
        <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">+</span>
      </label>
    </div>
  )
}

export function LabelsManagerView({ workspaceId }: LabelsManagerViewProps) {
  const { data: labels = [], isLoading } = useLabels(workspaceId)
  const { createLabel, isCreating, updateLabel, isUpdating, deleteLabel } =
    useLabelMutations(workspaceId)

  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState<string>(PRESET_LABEL_COLORS[0])
  const [createError, setCreateError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState<string>(PRESET_LABEL_COLORS[0])
  const [editError, setEditError] = useState<string | null>(null)

  const filteredLabels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return labels
    return labels.filter((l) => l.name.toLowerCase().includes(q))
  }, [labels, searchQuery])

  const totalTagUsages = useMemo(
    () => labels.reduce((sum, label) => sum + (label._count?.taskLabels ?? 0), 0),
    [labels],
  )

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError(null)
    const trimmed = newName.trim()
    if (!trimmed) return

    try {
      await createLabel({ name: trimmed, color: newColor.toUpperCase() })
      setNewName('')
    } catch (err) {
      setCreateError(getApiErrorMessage(err, 'Could not create label'))
    }
  }

  const startEditing = (label: Label) => {
    setEditingId(label.id)
    setEditName(label.name)
    setEditColor(label.color)
    setEditError(null)
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditError(null)
  }

  const handleSaveEdit = async (label: Label) => {
    const trimmed = editName.trim()
    if (!trimmed) {
      setEditError('Label name cannot be empty')
      return
    }

    if (trimmed === label.name && editColor.toUpperCase() === label.color.toUpperCase()) {
      cancelEditing()
      return
    }

    try {
      setEditError(null)
      await updateLabel({
        labelId: label.id,
        input: { name: trimmed, color: editColor.toUpperCase() },
      })
      setEditingId(null)
    } catch (err) {
      setEditError(getApiErrorMessage(err, 'Failed to update label'))
    }
  }

  const handleDelete = async (label: Label) => {
    const usageCount = label._count?.taskLabels ?? 0
    const message =
      usageCount > 0
        ? `Delete label "${label.name}"? It will be removed from ${usageCount} task${usageCount === 1 ? '' : 's'}.`
        : `Delete label "${label.name}"?`

    if (confirm(message)) {
      await deleteLabel(label.id)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span>🏷️</span>
            <span>Workspace Labels</span>
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Standardize taxonomy tags, colors, and track label usage across all projects
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300">
            {labels.length} {labels.length === 1 ? 'label' : 'labels'}
          </span>
          <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            {totalTagUsages} task {totalTagUsages === 1 ? 'assignment' : 'assignments'}
          </span>
        </div>
      </div>

      {/* Create New Label Card */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            Create a new label
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>Preview:</span>
            <LabelBadge name={newName.trim() || 'Sample Label'} color={newColor} />
          </div>
        </div>

        {createError && (
          <div className="mb-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-700 dark:text-red-400">
            {createError}
          </div>
        )}

        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Label Name
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value)
                setCreateError(null)
              }}
              placeholder="e.g. Bug, High Priority, Security..."
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
              Color ({newColor.toUpperCase()})
            </label>
            <div className="py-1">
              <ColorPickerBar selectedColor={newColor} onSelectColor={setNewColor} />
            </div>
          </div>

          <button
            type="submit"
            disabled={isCreating || !newName.trim()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreating ? 'Creating...' : '+ Add Label'}
          </button>
        </form>
      </div>

      {/* Filter & Labels Directory Table */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xs overflow-hidden">
        {/* Search Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 px-5 py-3.5 bg-gray-50/60 dark:bg-gray-800/40">
          <div className="relative flex-1 max-w-xs">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
              🔍
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter labels by name..."
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 pl-8 pr-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          {editError && (
            <span className="text-xs font-medium text-red-600 dark:text-red-400">{editError}</span>
          )}
        </div>

        {/* Table Content */}
        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            Loading workspace labels...
          </div>
        ) : filteredLabels.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-2xl mb-1">🏷️</div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {searchQuery.trim() ? 'No matching labels found' : 'No labels created yet'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {searchQuery.trim()
                ? 'Try searching for a different keyword.'
                : 'Use the form above to add your first workspace label.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                <tr>
                  <th className="py-3 px-5">Label</th>
                  <th className="py-3 px-4">Hex Code</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredLabels.map((label) => {
                  const isEditing = editingId === label.id
                  const usageCount = label._count?.taskLabels ?? 0

                  return (
                    <tr
                      key={label.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition"
                    >
                      {/* Column 1: Label Badge or Inline Editor */}
                      <td className="py-3 px-5">
                        {isEditing ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editName}
                                maxLength={50}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    void handleSaveEdit(label)
                                  } else if (e.key === 'Escape') {
                                    cancelEditing()
                                  }
                                }}
                                autoFocus
                                className="rounded-md border border-indigo-400 bg-white dark:bg-gray-900 px-2.5 py-1 text-xs font-medium text-gray-900 dark:text-gray-100 focus:outline-hidden"
                              />
                              <LabelBadge name={editName.trim() || 'Preview'} color={editColor} />
                            </div>
                            <ColorPickerBar
                              selectedColor={editColor}
                              onSelectColor={setEditColor}
                              compact
                            />
                          </div>
                        ) : (
                          <LabelBadge name={label.name} color={label.color} />
                        )}
                      </td>

                      {/* Column 2: Hex Code */}
                      <td className="py-3 px-4 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                        {isEditing ? editColor.toUpperCase() : label.color.toUpperCase()}
                      </td>

                      {/* Column 3: Usage Count */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            usageCount > 0
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {usageCount > 0
                            ? `Used in ${usageCount} task${usageCount === 1 ? '' : 's'}`
                            : 'Unused'}
                        </span>
                      </td>

                      {/* Column 4: Created At */}
                      <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                        {formatDisplayDate(label.createdAt)}
                      </td>

                      {/* Column 5: Actions */}
                      <td className="py-3 px-5 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handleSaveEdit(label)}
                              className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 transition cursor-pointer disabled:opacity-50"
                            >
                              {isUpdating ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              className="rounded-md border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditing(label)}
                              className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition cursor-pointer"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(label)}
                              className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:border-red-200 dark:hover:border-red-800 transition cursor-pointer"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
