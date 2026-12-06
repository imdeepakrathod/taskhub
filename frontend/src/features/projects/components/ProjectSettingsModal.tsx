import { useState } from 'react'

import { useProjectMutations } from '../hooks/useProjectMutations'

type ProjectSettingsModalProps = {
  isOpen: boolean
  workspaceId: string
  projectId: string
  projectName: string
  projectDescription?: string | null
  onClose: () => void
  onDeleted: () => void
  onRenamed: (newName: string) => void
}

export function ProjectSettingsModal({
  isOpen,
  workspaceId,
  projectId,
  projectName,
  projectDescription = '',
  onClose,
  onDeleted,
  onRenamed,
}: ProjectSettingsModalProps) {
  const { updateProject, isUpdating, deleteProject, isDeleting } = useProjectMutations(workspaceId)

  const [name, setName] = useState(projectName)
  const [description, setDescription] = useState(projectDescription ?? '')
  const [confirmNameInput, setConfirmNameInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmed = name.trim()

    if (!trimmed) return

    try {
      await updateProject({
        projectId,
        input: { name: trimmed, description: description.trim() },
      })
      onRenamed(trimmed)
      onClose()
    } catch {
      setError('Failed to update project.')
    }
  }

  const handleDelete = async () => {
    if (confirmNameInput !== projectName) return

    try {
      await deleteProject(projectId)
      onClose()
      onDeleted()
    } catch {
      setError('Failed to delete project.')
    }
  }

  const isDeleteConfirmed = confirmNameInput === projectName

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-gray-900 p-6 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Project Settings</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg leading-none cursor-pointer"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">
            {error}
          </div>
        )}

        {/* General Settings */}
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isUpdating || !name.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
            >
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Danger Zone */}
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/30 p-4 space-y-3">
          <h4 className="text-sm font-bold text-red-800 dark:text-red-300">Danger Zone</h4>
          <p className="text-xs text-red-700 dark:text-red-400 leading-relaxed">
            Deleting this project will permanently remove all associated tasks, comments, tags, and
            analytics. This action cannot be undone.
          </p>

          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              To confirm, type{' '}
              <span className="font-bold text-red-700 dark:text-red-400">{projectName}</span> below:
            </label>
            <input
              type="text"
              value={confirmNameInput}
              onChange={(e) => setConfirmNameInput(e.target.value)}
              placeholder={projectName}
              className="w-full rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-gray-900 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-red-600 focus:outline-none focus:ring-1 focus:ring-red-600"
            />
          </div>

          <button
            type="button"
            onClick={handleDelete}
            disabled={!isDeleteConfirmed || isDeleting}
            className="w-full rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40 transition"
          >
            {isDeleting
              ? 'Deleting project...'
              : 'I understand the consequences, delete this project'}
          </button>
        </div>
      </div>
    </div>
  )
}
