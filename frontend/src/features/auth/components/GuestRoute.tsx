import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { FullPageLoader } from '../../../components/FullPageLoader'

import { useAuth } from '../hooks/useAuth'
import { getAuthRedirectPath, type AuthLocationState } from '../utils/redirectTarget'

export function GuestRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth()
  const location = useLocation()
  const from = (location.state as AuthLocationState | null)?.from

  if (isBootstrapping) {
    return <FullPageLoader />
  }

  if (isAuthenticated) {
    return <Navigate to={getAuthRedirectPath(from)} replace />
  }

  return <Outlet />
}
