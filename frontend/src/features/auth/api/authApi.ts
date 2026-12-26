import { api, publicApi, restoreAuthSession } from '../../../lib/axios'

import { authSession } from '../authSession'
import type {
  ApiSuccess,
  AuthSession,
  AuthUser,
  ChangePasswordInput,
  LoginInput,
  LogoutAllResponse,
  RegisterInput,
  SessionsSummaryResponse,
  UpdateProfileInput,
} from '../types'

export async function login(input: LoginInput): Promise<AuthSession> {
  const response = await publicApi.post<ApiSuccess<AuthSession>>('/auth/login', input)

  const session = response.data.data

  authSession.setSession(session)

  return session
}

export async function register(input: RegisterInput): Promise<AuthUser> {
  const response = await publicApi.post<ApiSuccess<{ user: AuthUser }>>('/auth/register', input)

  return response.data.data.user
}

export async function updateProfile(input: UpdateProfileInput): Promise<AuthUser> {
  const response = await api.patch<ApiSuccess<{ user: AuthUser }>>('/auth/me', input)
  const user = response.data.data.user
  authSession.updateUser(user)
  return user
}

export async function changePassword(input: ChangePasswordInput): Promise<AuthSession> {
  const response = await api.patch<ApiSuccess<AuthSession>>('/auth/password', input)
  const session = response.data.data
  authSession.setSession(session)
  return session
}

export async function fetchActiveSessionsCount(): Promise<SessionsSummaryResponse> {
  const response = await api.get<ApiSuccess<SessionsSummaryResponse>>('/auth/sessions')
  return response.data.data
}

export async function logoutAllSessions(): Promise<LogoutAllResponse> {
  try {
    const response = await api.post<ApiSuccess<LogoutAllResponse>>('/auth/logout-all')
    return response.data.data
  } finally {
    authSession.clearSession()
  }
}

export async function logout(): Promise<void> {
  try {
    await publicApi.post('/auth/logout')
  } finally {
    authSession.clearSession()
  }
}

export async function bootstrapSession(): Promise<void> {
  try {
    await restoreAuthSession()
  } catch {
    authSession.clearSession()
  }
}
