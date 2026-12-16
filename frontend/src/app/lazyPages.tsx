import { Suspense, lazy } from 'react'

import { FullPageLoader } from '../components/FullPageLoader'

const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const LoginPage = lazy(() => import('../pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

export function LazyDashboardPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <DashboardPage />
    </Suspense>
  )
}

export function LazyLoginPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <LoginPage />
    </Suspense>
  )
}

export function LazyRegisterPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <RegisterPage />
    </Suspense>
  )
}

export function LazyNotFoundPage() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <NotFoundPage />
    </Suspense>
  )
}
