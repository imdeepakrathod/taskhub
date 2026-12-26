import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthContext } from '../../auth/AuthContext'
import type { Workspace } from '../types'
import { WorkspaceSettingsView } from './WorkspaceSettingsView'

const mockUpdateWorkspace = vi.fn()
const mockDeleteWorkspace = vi.fn()
const mockUpdateProfile = vi.fn()
const mockChangePassword = vi.fn()
const mockFetchActiveSessionsCount = vi.fn()
const mockLogoutAllSessions = vi.fn()

vi.mock('../hooks/useWorkspaceMutations', () => ({
  useWorkspaceMutations: () => ({
    updateWorkspace: mockUpdateWorkspace,
    isUpdating: false,
    deleteWorkspace: mockDeleteWorkspace,
    isDeleting: false,
  }),
}))

vi.mock('../../auth/api/authApi', () => ({
  updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
  changePassword: (...args: unknown[]) => mockChangePassword(...args),
  fetchActiveSessionsCount: (...args: unknown[]) => mockFetchActiveSessionsCount(...args),
  logoutAllSessions: (...args: unknown[]) => mockLogoutAllSessions(...args),
}))

const sampleWorkspace: Workspace = {
  id: 'ws-1',
  name: 'Engineering Hub',
  slug: 'engineering-hub',
  role: 'OWNER',
  createdAt: '2026-01-10T00:00:00.000Z',
  updatedAt: '2026-01-10T00:00:00.000Z',
}

function renderSettings(workspace: Workspace = sampleWorkspace, initialEntry = '/w/ws-1/settings') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const onWorkspaceDeleted = vi.fn()
  const onNavigateView = vi.fn()

  const view = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          user: {
            id: 'u-1',
            name: 'Deepak Rathod',
            email: 'deepak@taskhub.dev',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          accessToken: 'jwt',
          isAuthenticated: true,
          isBootstrapping: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route
              path="/w/:workspaceId/settings"
              element={
                <WorkspaceSettingsView
                  workspace={workspace}
                  onWorkspaceDeleted={onWorkspaceDeleted}
                  onNavigateView={onNavigateView}
                />
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )

  return { ...view, onWorkspaceDeleted, onNavigateView }
}

describe('WorkspaceSettingsView & AccountSecurityPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateWorkspace.mockResolvedValue(sampleWorkspace)
    mockUpdateProfile.mockResolvedValue({
      id: 'u-1',
      name: 'Deepak Lead',
      email: 'deepak@taskhub.dev',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    mockChangePassword.mockResolvedValue({
      user: {
        id: 'u-1',
        name: 'Deepak Rathod',
        email: 'deepak@taskhub.dev',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      accessToken: 'new-jwt',
    })
    mockFetchActiveSessionsCount.mockResolvedValue({ activeSessionsCount: 2 })
    mockLogoutAllSessions.mockResolvedValue({ revokedSessionsCount: 2 })
  })

  it('allows OWNER to rename workspace and protects MEMBER from workspace modifications', async () => {
    const user = userEvent.setup()
    const { rerender, onWorkspaceDeleted, onNavigateView } = renderSettings()

    expect(screen.getByText('engineering-hub')).toBeInTheDocument()
    const nameInput = screen.getByLabelText(/workspace name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Platform Core')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(mockUpdateWorkspace).toHaveBeenCalledWith({
      workspaceId: 'ws-1',
      name: 'Platform Core',
    })

    // Non-owner MEMBER view disables rename & hides Danger Zone
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <AuthContext.Provider
          value={{
            user: {
              id: 'u-1',
              name: 'Deepak Rathod',
              email: 'deepak@taskhub.dev',
              createdAt: '2026-01-01T00:00:00.000Z',
            },
            accessToken: 'jwt',
            isAuthenticated: true,
            isBootstrapping: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
          }}
        >
          <MemoryRouter initialEntries={['/w/ws-1/settings']}>
            <Routes>
              <Route
                path="/w/:workspaceId/settings"
                element={
                  <WorkspaceSettingsView
                    workspace={{ ...sampleWorkspace, role: 'MEMBER' }}
                    onWorkspaceDeleted={onWorkspaceDeleted}
                    onNavigateView={onNavigateView}
                  />
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>,
    )

    expect(screen.getByLabelText(/workspace name/i)).toBeDisabled()
    expect(screen.queryByRole('button', { name: /delete this workspace/i })).not.toBeInTheDocument()
  })

  it('renders Account & Security section with profile update, password validation, and sign out all devices', async () => {
    const user = userEvent.setup()
    renderSettings(sampleWorkspace, '/w/ws-1/settings?section=account')

    expect(await screen.findByText('2 active sessions')).toBeInTheDocument()

    // Update profile name
    const profileInput = screen.getByLabelText(/display name/i)
    await user.clear(profileInput)
    await user.type(profileInput, 'Deepak Lead')
    await user.click(screen.getByRole('button', { name: /save profile/i }))

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith({ name: 'Deepak Lead' })
    })

    // Change password mismatch warning then valid submission
    await user.type(screen.getByLabelText(/^current password$/i), 'OldPassword1234!')
    await user.type(screen.getByLabelText(/^new password$/i), 'NewStrongPass123!')
    await user.type(screen.getByLabelText(/confirm new password/i), 'DifferentPass123!')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    expect(screen.getByText(/do not match/i)).toBeInTheDocument()
    expect(mockChangePassword).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText(/confirm new password/i))
    await user.type(screen.getByLabelText(/confirm new password/i), 'NewStrongPass123!')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith({
        currentPassword: 'OldPassword1234!',
        newPassword: 'NewStrongPass123!',
      })
    })

    // Two-step confirmation for signing out all devices
    await user.click(screen.getByRole('button', { name: /sign out all devices/i }))
    await user.click(screen.getByRole('button', { name: /confirm sign out everywhere/i }))

    await waitFor(() => {
      expect(mockLogoutAllSessions).toHaveBeenCalledTimes(1)
    })
  })
})
