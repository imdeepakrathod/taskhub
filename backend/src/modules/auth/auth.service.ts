import { Prisma } from '../../generated/prisma/client.js'

import { ConflictError, UnauthorizedError } from '../../common/errors/httpErrors.js'
import { signAccessToken } from '../../common/utils/jwt.js'
import { hashPassword, verifyPassword } from '../../common/utils/password.js'
import { generateRefreshToken } from '../../common/utils/refreshToken.js'

import {
  countActiveUserRefreshTokens,
  createRefreshToken,
  createUser,
  findUserByEmail,
  findUserCredentialsByEmail,
  findUserCredentialsById,
  revokeAllUserRefreshTokens,
  updateUserName,
  updateUserPasswordAndRotateSessions,
} from './auth.repository.js'
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './auth.schema.js'

function createEmailConflictError(): ConflictError {
  return new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_EXISTS')
}

export async function registerUser(input: RegisterInput) {
  const existingUser = await findUserByEmail(input.email)

  if (existingUser) {
    throw createEmailConflictError()
  }

  const passwordHash = await hashPassword(input.password)

  try {
    return await createUser({
      name: input.name,
      email: input.email,
      passwordHash,
    })
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw createEmailConflictError()
    }

    throw error
  }
}

const dummyHashPromise = hashPassword('invalid-password-placeholder')

function createInvalidCredentialsError(): UnauthorizedError {
  return new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS')
}

export async function loginUser(input: LoginInput) {
  const user = await findUserCredentialsByEmail(input.email)

  if (!user) {
    await verifyPassword(await dummyHashPromise, input.password)
    throw createInvalidCredentialsError()
  }

  const isPasswordValid = await verifyPassword(user.passwordHash, input.password)

  if (!isPasswordValid) {
    throw createInvalidCredentialsError()
  }

  const refreshToken = generateRefreshToken()

  await createRefreshToken({
    tokenHash: refreshToken.tokenHash,
    userId: user.id,
    expiresAt: refreshToken.expiresAt,
  })

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  }
  return {
    user: safeUser,
    accessToken: signAccessToken({
      sub: user.id,
      email: user.email,
    }),
    refreshToken: refreshToken.rawToken,
  }
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  return updateUserName(userId, input.name)
}

export async function changeUserPassword(userId: string, input: ChangePasswordInput) {
  const user = await findUserCredentialsById(userId)

  if (!user) {
    throw new UnauthorizedError('Authentication required', 'UNAUTHENTICATED')
  }

  const isCurrentValid = await verifyPassword(user.passwordHash, input.currentPassword)
  if (!isCurrentValid) {
    throw new UnauthorizedError('Current password is incorrect', 'INVALID_CURRENT_PASSWORD')
  }

  const newPasswordHash = await hashPassword(input.newPassword)
  const nextRefreshToken = generateRefreshToken()

  const updatedUser = await updateUserPasswordAndRotateSessions({
    userId: user.id,
    passwordHash: newPasswordHash,
    nextRefreshTokenHash: nextRefreshToken.tokenHash,
    nextRefreshExpiresAt: nextRefreshToken.expiresAt,
  })

  return {
    user: updatedUser,
    accessToken: signAccessToken({
      sub: updatedUser.id,
      email: updatedUser.email,
    }),
    refreshToken: nextRefreshToken.rawToken,
  }
}

export async function getActiveSessionsSummary(userId: string) {
  const activeSessionsCount = await countActiveUserRefreshTokens(userId)
  return { activeSessionsCount }
}

export async function revokeAllSessionsForUser(userId: string) {
  const revokedSessionsCount = await revokeAllUserRefreshTokens(userId)
  return { revokedSessionsCount }
}
