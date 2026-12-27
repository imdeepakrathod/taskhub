import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '../../../constants/queryKeys'
import { formatDisplayDate } from '../../../lib/date'
import {
  changePassword,
  fetchActiveSessionsCount,
  logoutAllSessions,
  updateProfile,
} from '../api/authApi'
import { getAuthErrorMessage } from '../api/getAuthErrorMessage'
import { useAuth } from '../hooks/useAuth'
import type { ChangePasswordInput, UpdateProfileInput } from '../types'

function getInitials(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function AccountSecurityPanel() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // Profile form state
  const [name, setName] = useState(user?.name ?? '')
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  // Session revocation confirmation
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false)
  const [sessionError, setSessionError] = useState<string | null>(null)

  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: queryKeys.auth.sessions,
    queryFn: fetchActiveSessionsCount,
  })

  const profileMutation = useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(input),
    onSuccess: (updatedUser) => {
      setName(updatedUser.name)
      setProfileError(null)
      setProfileMessage('Display name updated across your workspace.')
    },
    onError: (err) => {
      setProfileMessage(null)
      setProfileError(getAuthErrorMessage(err))
    },
  })

  const passwordMutation = useMutation({
    mutationFn: (input: ChangePasswordInput) => changePassword(input),
    onSuccess: () => {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordError(null)
      setPasswordMessage('Password changed successfully. All other devices have been signed out.')
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.sessions })
    },
    onError: (err) => {
      setPasswordMessage(null)
      setPasswordError(getAuthErrorMessage(err))
    },
  })

  const logoutAllMutation = useMutation({
    mutationFn: () => logoutAllSessions(),
    onError: (err) => {
      setConfirmLogoutAll(false)
      setSessionError(getAuthErrorMessage(err))
    },
  })

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMessage(null)
    setProfileError(null)

    const trimmed = name.trim()
    if (trimmed.length < 2) {
      setProfileError('Name must contain at least 2 characters.')
      return
    }

    profileMutation.mutate({ name: trimmed })
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage(null)
    setPasswordError(null)

    if (newPassword.length < 12) {
      setPasswordError('New password must contain at least 12 characters.')
      return
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    passwordMutation.mutate({ currentPassword, newPassword })
  }

  const isNameUnchanged = name.trim() === (user?.name ?? '').trim()

  return (
    <div className="space-y-6">
      {/* ── Profile Details Card ──────────────────────────────── */}
      <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-sm font-bold text-indigo-700 dark:text-indigo-300">
              {getInitials(user?.name ?? user?.email ?? 'U')}
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                Profile Information
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user?.email}
                {user?.createdAt && ` · Member since ${formatDisplayDate(user.createdAt)}`}
              </p>
            </div>
          </div>
        </div>

        {profileError && (
          <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-600 dark:text-red-400">
            {profileError}
          </div>
        )}
        {profileMessage && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            ✓ {profileMessage}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-md">
          <div>
            <label
              htmlFor="account-display-name"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="account-display-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <button
            type="submit"
            disabled={profileMutation.isPending || isNameUnchanged || name.trim().length < 2}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
          >
            {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      {/* ── Change Password Card ──────────────────────────────── */}
      <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xs space-y-5">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-4">
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Change Password</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Requires at least 12 characters. Updating your password signs out all other active
            devices automatically.
          </p>
        </div>

        {passwordError && (
          <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-600 dark:text-red-400">
            {passwordError}
          </div>
        )}
        {passwordMessage && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            ✓ {passwordMessage}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
          <div>
            <label
              htmlFor="account-current-password"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5"
            >
              Current Password
            </label>
            <input
              id="account-current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label
              htmlFor="account-new-password"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5"
            >
              New Password
            </label>
            <input
              id="account-new-password"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label
              htmlFor="account-confirm-password"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1.5"
            >
              Confirm New Password
            </label>
            <input
              id="account-confirm-password"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <button
            type="submit"
            disabled={
              passwordMutation.isPending || !currentPassword || !newPassword || !confirmPassword
            }
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
          >
            {passwordMutation.isPending ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* ── Active Sessions Security Card ─────────────────────── */}
      <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
              Active Sessions
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Revoke all refresh tokens across every browser and device immediately.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {sessionsLoading
              ? 'Checking sessions...'
              : `${sessionsData?.activeSessionsCount ?? 0} active ${
                  sessionsData?.activeSessionsCount === 1 ? 'session' : 'sessions'
                }`}
          </span>
        </div>

        {sessionError && (
          <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-600 dark:text-red-400">
            {sessionError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {!confirmLogoutAll ? (
            <button
              type="button"
              onClick={() => setConfirmLogoutAll(true)}
              className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 transition cursor-pointer"
            >
              Sign out all devices
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={logoutAllMutation.isPending}
                onClick={() => logoutAllMutation.mutate()}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition cursor-pointer"
              >
                {logoutAllMutation.isPending
                  ? 'Revoking sessions...'
                  : 'Confirm sign out everywhere'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmLogoutAll(false)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
