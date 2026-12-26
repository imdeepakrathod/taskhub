import { Navigate, createBrowserRouter } from 'react-router-dom'

import { GuestRoute, ProtectedRoute } from '../features/auth'
import { LazyDashboardPage, LazyLoginPage, LazyNotFoundPage, LazyRegisterPage } from './lazyPages'

export const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      {
        path: '/login',
        element: <LazyLoginPage />,
      },
      {
        path: '/register',
        element: <LazyRegisterPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: '/dashboard',
        element: <LazyDashboardPage />,
      },
      {
        path: '/w/:workspaceId',
        element: <LazyDashboardPage />,
        children: [
          {
            index: true,
            element: <Navigate to="overview" replace />,
          },
          {
            path: 'overview',
            element: null,
          },
          {
            path: 'projects',
            element: null,
          },
          {
            path: 'projects/:projectId',
            element: null,
          },
          {
            path: 'my-tasks',
            element: null,
          },
          {
            path: 'labels',
            element: null,
          },
          {
            path: 'activity',
            element: null,
          },
          {
            path: 'team',
            element: null,
          },
          {
            path: 'settings',
            element: null,
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <LazyNotFoundPage />,
  },
])
