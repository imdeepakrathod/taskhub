import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, Check, Settings, Tag, User, Users } from 'lucide-react'

import { formatDisplayDate } from '../../../lib/date'
import { AccountSecurityPanel } from '../../auth/components/AccountSecurityPanel'
import { useWorkspaceMutations } from '../hooks/useWorkspaceMutations'
import type { Workspace } from '../types'

type WorkspaceSettingsViewProps = {
  workspace: Workspace
  onWorkspaceDeleted: () => void
  onNavigateView: (view: 'team' | 'labels') => void
}

type SettingsSection = 'workspace' | 'account'

const roleBadgeStyles = {
  OWNER:
    'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  ADMIN:
    'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  MEMBER:
    'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
} as const

export function WorkspaceSettingsView({
  workspace,
  onWorkspaceDeleted,
  onNavigateView,
}: WorkspaceSettingsViewProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawSection = searchParams.get('section')
  const activeSection: SettingsSection = rawSection === 'account' ? 'account' : 'workspace'

  const { updateWorkspace, isUpdating, deleteWorkspace, isDeleting } = useWorkspaceMutations()

  const [name, setName] = useState(workspace.name)
  const [confirmNameInput, setConfirmNameInput] = useState('')
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canManageWorkspace = workspace.role === 'OWNER' || workspace.role === 'ADMIN'
  const isOwner = workspace.role === 'OWNER'

  const selectSection = (section: SettingsSection) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (section === 'workspace') {
        next.delete('section')
      } else {
        next.set('section', section)
      }
      return next
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canManageWorkspace) return

    setError(null)
    setSaveMessage(null)
    const trimmed = name.trim()
    if (!trimmed) return

    try {
      await updateWorkspace({ workspaceId: workspace.id, name: trimmed })
      setSaveMessage('Workspace details updated.')
    } catch {
      setError('Failed to update workspace settings.')
    }
  }

  const handleDelete = async () => {
    if (!isOwner || confirmNameInput !== workspace.name) return

    setError(null)
    try {
      await deleteWorkspace(workspace.id)
      onWorkspaceDeleted()
    } catch {
      setError('Failed to delete workspace.')
    }
  }

  const isDeleteConfirmed = confirmNameInput === workspace.name
  const isNameUnchanged = name.trim() === workspace.name.trim()

  return (
    <div className="space-y-6">
      {/* Header & Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Settings className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <span>Settings</span>
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            Manage {workspace.name} configuration, personal profile, and account security
          </p>
        </div>

        <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-0.5 shadow-2xs">
          <button
            type="button"
            onClick={() => selectSection('workspace')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeSection === 'workspace'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Workspace</span>
          </button>
          <button
            type="button"
            onClick={() => selectSection('account')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeSection === 'account'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Profile &amp; Security</span>
          </button>
        </div>
      </div>

      {activeSection === 'account' ? (
        <AccountSecurityPanel />
      ) : (
        <div className="space-y-6">
          {/* Workspace Details & Rename Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                  Workspace Details
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Slug:{' '}
                  <code className="rounded bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 text-[11px] font-mono text-gray-700 dark:text-gray-300">
                    {workspace.slug}
                  </code>
                  {' · '}Created {formatDisplayDate(workspace.createdAt)}
                </p>
              </div>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  roleBadgeStyles[workspace.role]
                }`}
              >
                {workspace.role}
              </span>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}
            {saveMessage && (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{saveMessage}</span>
              </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-4 max-w-md">
              <div>
                <label
                  htmlFor="workspace-settings-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5"
                >
                  Workspace Name
                </label>
                <input
                  id="workspace-settings-name"
                  type="text"
                  required
                  disabled={!canManageWorkspace}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 disabled:opacity-60 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
                {!canManageWorkspace && (
                  <p className="mt-1.5 text-xs text-gray-400 italic">
                    Only workspace owners and admins can rename this workspace.
                  </p>
                )}
              </div>

              {canManageWorkspace && (
                <button
                  type="submit"
                  disabled={isUpdating || isNameUnchanged || !name.trim()}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
                >
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </form>
          </section>

          {/* Quick Directory Links */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onNavigateView('team')}
              className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 text-left hover:border-indigo-300 dark:hover:border-indigo-600 transition cursor-pointer shadow-2xs"
            >
              <div>
                <div className="inline-flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-gray-100">
                  <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Team &amp; Permissions</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                  Invite teammates and manage OWNER, ADMIN, or MEMBER roles
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('labels')}
              className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 text-left hover:border-indigo-300 dark:hover:border-indigo-600 transition cursor-pointer shadow-2xs"
            >
              <div>
                <div className="inline-flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-gray-100">
                  <Tag className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Workspace Labels</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                  Configure shared color taxonomy across all projects
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </section>

          {/* Danger Zone (OWNER only) */}
          {isOwner ? (
            <section className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/30 p-6 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-red-800 dark:text-red-300">Danger Zone</h4>
                <p className="text-xs text-red-700 dark:text-red-400 leading-relaxed mt-1">
                  Deleting this workspace will permanently erase all projects, tasks, labels,
                  attachments, and team memberships. This action cannot be undone.
                </p>
              </div>

              <div className="space-y-2 max-w-md">
                <label
                  htmlFor="workspace-delete-confirm"
                  className="block text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  To confirm, type{' '}
                  <span className="font-bold text-red-700 dark:text-red-400">{workspace.name}</span>{' '}
                  below:
                </label>
                <input
                  id="workspace-delete-confirm"
                  type="text"
                  value={confirmNameInput}
                  onChange={(e) => setConfirmNameInput(e.target.value)}
                  placeholder={workspace.name}
                  className="w-full rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-gray-900 px-3.5 py-2 text-xs text-gray-900 dark:text-gray-100 focus:border-red-600 focus:outline-none focus:ring-1 focus:ring-red-600"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={!isDeleteConfirmed || isDeleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40 transition cursor-pointer"
              >
                {isDeleting ? 'Deleting workspace...' : 'Delete this workspace'}
              </button>
            </section>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-500 italic">
              Only the workspace owner can delete this workspace.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
