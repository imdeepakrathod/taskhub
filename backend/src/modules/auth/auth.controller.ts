import type { Request, Response } from 'express'

import { UnauthorizedError } from '../../common/errors/httpErrors.js'

import {
  changeUserPassword,
  getActiveSessionsSummary,
  loginUser,
  registerUser,
  revokeAllSessionsForUser,
  updateUserProfile,
} from './auth.service.js'
import { logoutSession, refreshSession } from './auth.session.service.js'
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './auth.schema.js'

import {
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE,
  setRefreshTokenCookie,
} from '../../common/utils/authCookies.js'

type RegisterRequest = Request<Record<string, never>, unknown, RegisterInput>
type LoginRequest = Request<Record<string, never>, unknown, LoginInput>
type UpdateProfileRequest = Request<Record<string, never>, unknown, UpdateProfileInput>
type ChangePasswordRequest = Request<Record<string, never>, unknown, ChangePasswordInput>

function requireAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required', 'UNAUTHENTICATED')
  }
  return req.user.id
}

export async function registerController(req: RegisterRequest, res: Response): Promise<void> {
  const user = await registerUser(req.body)

  res.status(201).json({
    status: 'success',
    data: {
      user,
    },
  })
}

export async function loginController(req: LoginRequest, res: Response): Promise<void> {
  const result = await loginUser(req.body)

  setRefreshTokenCookie(res, result.refreshToken)

  res.status(200).json({
    status: 'success',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  })
}

export async function refreshController(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_TOKEN_COOKIE]
  const result = await refreshSession(rawToken)

  setRefreshTokenCookie(res, result.refreshToken)

  res.status(200).json({
    status: 'success',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  })
}

export async function logoutController(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_TOKEN_COOKIE]

  await logoutSession(rawToken)
  clearRefreshTokenCookie(res)

  res.status(204).send()
}

export async function updateProfileController(
  req: UpdateProfileRequest,
  res: Response,
): Promise<void> {
  const userId = requireAuthenticatedUserId(req)
  const user = await updateUserProfile(userId, req.body)

  res.status(200).json({
    status: 'success',
    data: {
      user,
    },
  })
}

export async function changePasswordController(
  req: ChangePasswordRequest,
  res: Response,
): Promise<void> {
  const userId = requireAuthenticatedUserId(req)
  const result = await changeUserPassword(userId, req.body)

  setRefreshTokenCookie(res, result.refreshToken)

  res.status(200).json({
    status: 'success',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  })
}

export async function getSessionsController(req: Request, res: Response): Promise<void> {
  const userId = requireAuthenticatedUserId(req)
  const summary = await getActiveSessionsSummary(userId)

  res.status(200).json({
    status: 'success',
    data: summary,
  })
}

export async function logoutAllController(req: Request, res: Response): Promise<void> {
  const userId = requireAuthenticatedUserId(req)
  const result = await revokeAllSessionsForUser(userId)

  clearRefreshTokenCookie(res)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}
