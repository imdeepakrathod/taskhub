import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AuthContext, type AuthContextValue } from '../features/auth/AuthContext'
import { GuestRoute } from '../features/auth/components/GuestRoute'
import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { getAuthRedirectPath } from '../features/auth/utils/redirectTarget'
import { LoginPage } from '../pages/LoginPage'

function LocationEcho({ label }: { label: string }) {
  const location = useLocation()
  return (
    <div>
      <span>{label}</span>
      <span data-testid="current-url">{`${location.pathname}${location.search}`}</span>
    </div>
  )
}

const MOCK_USER = {
  id: 'u-1',
  name: 'Deepak',
  email: 'deepak@taskhub.dev',
  createdAt: '2026-01-01T00:00:00.000Z',
}

function createAuthValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isBootstrapping: false,
    login: vi.fn(async () => ({
      user: MOCK_USER,
      accessToken: 'jwt-token',
    })),
    register: vi.fn(async () => MOCK_USER),
    logout: vi.fn(async () => {}),
    ...overrides,
  }
}

describe('Auth & URL Deep-Linking Flow', () => {
  it('builds auth redirect paths preserving query strings and hashes cleanly', () => {
    expect(getAuthRedirectPath(undefined)).toBe('/dashboard')
    expect(
      getAuthRedirectPath({
        pathname: '/w/ws-1/projects/proj-9',
        search: '?task=task-42',
        hash: '#comments',
      }),
    ).toBe('/w/ws-1/projects/proj-9?task=task-42#comments')
  })

  it('redirects unauthenticated deep-link visitors to /login and restores exact ?task= URL after sign-in', async () => {
    const user = userEvent.setup()
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const loginSpy = vi.fn()

    function StatefulAuthRouter() {
      const [isAuthenticated, setIsAuthenticated] = useState(false)
      const value = createAuthValue({
        isAuthenticated,
        user: isAuthenticated ? MOCK_USER : null,
        login: async (input) => {
          loginSpy(input)
          setIsAuthenticated(true)
          return {
            user: MOCK_USER,
            accessToken: 'token-123',
          }
        },
      })

      return (
        <AuthContext.Provider value={value}>
          <MemoryRouter initialEntries={['/w/ws-1/projects/proj-9?task=task-42']}>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
              </Route>
              <Route element={<ProtectedRoute />}>
                <Route
                  path="/w/:workspaceId/projects/:projectId"
                  element={<LocationEcho label="Project Target" />}
                />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      )
    }

    render(
      <QueryClientProvider client={queryClient}>
        <StatefulAuthRouter />
      </QueryClientProvider>,
    )

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()

    await user.type(screen.getByLabelText(/email address/i), 'deepak@taskhub.dev')
    await user.type(screen.getByLabelText(/password/i), 'Password123!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'deepak@taskhub.dev',
        password: 'Password123!',
      })
    })

    expect(await screen.findByTestId('current-url')).toHaveTextContent(
      '/w/ws-1/projects/proj-9?task=task-42',
    )
  })

  it('redirects already authenticated users away from guest-only /login route', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider
          value={createAuthValue({
            isAuthenticated: true,
            user: MOCK_USER,
          })}
        >
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
              </Route>
              <Route path="/dashboard" element={<LocationEcho label="Dashboard" />} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByTestId('current-url')).toHaveTextContent('/dashboard')
  })
})
