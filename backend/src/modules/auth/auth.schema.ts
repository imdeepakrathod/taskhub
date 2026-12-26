import { z } from 'zod'

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must contain at least 2 characters')
  .max(100, 'Name cannot exceed 100 characters')

const newPasswordSchema = z
  .string()
  .min(12, 'Password must contain at least 12 characters')
  .max(128, 'Password cannot exceed 128 characters')

export const registerBodySchema = z
  .object({
    name: nameSchema,

    email: z
      .string()
      .trim()
      .email('A valid email address is required')
      .max(255, 'Email cannot exceed 255 characters')
      .transform((email) => email.toLowerCase()),

    password: newPasswordSchema,
  })
  .strict()

export const loginBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('A valid email address is required')
      .max(255)
      .transform((email) => email.toLowerCase()),

    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict()

export const updateProfileBodySchema = z
  .object({
    name: nameSchema,
  })
  .strict()

export const changePasswordBodySchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: newPasswordSchema,
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  })

export type LoginInput = z.infer<typeof loginBodySchema>
export type RegisterInput = z.infer<typeof registerBodySchema>
export type UpdateProfileInput = z.infer<typeof updateProfileBodySchema>
export type ChangePasswordInput = z.infer<typeof changePasswordBodySchema>
