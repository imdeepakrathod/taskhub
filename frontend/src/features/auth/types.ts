export type AuthUser = {
  id: string
  name: string
  email: string
  createdAt: string
}

export type AuthSession = {
  user: AuthUser
  accessToken: string
}

export type LoginInput = {
  email: string
  password: string
}

export type RegisterInput = {
  name: string
  email: string
  password: string
}

export type UpdateProfileInput = {
  name: string
}

export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
}

export type SessionsSummaryResponse = {
  activeSessionsCount: number
}

export type LogoutAllResponse = {
  revokedSessionsCount: number
}

export type ApiSuccess<T> = {
  status: 'success'
  data: T
}
