import { z } from 'zod'

export const createSubtaskBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Subtask title is required')
      .max(300, 'Subtask title cannot exceed 300 characters'),
  })
  .strict()

export const updateSubtaskBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Subtask title cannot be empty')
      .max(300, 'Subtask title cannot exceed 300 characters')
      .optional(),
    completed: z.boolean().optional(),
    position: z.number().int().min(0).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined || data.completed !== undefined || data.position !== undefined,
    {
      message: 'At least one field (title, completed, or position) must be provided',
    },
  )

export type CreateSubtaskInput = z.infer<typeof createSubtaskBodySchema>
export type UpdateSubtaskInput = z.infer<typeof updateSubtaskBodySchema>
