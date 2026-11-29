import { z } from 'zod'

export const createWorklogBodySchema = z
  .object({
    durationMinutes: z
      .number()
      .int('Duration in minutes must be an integer')
      .min(1, 'Duration must be at least 1 minute')
      .max(10080, 'Cannot log more than 7 days (10,080 minutes) in a single entry'),
    description: z
      .string()
      .trim()
      .max(1000, 'Description cannot exceed 1000 characters')
      .nullable()
      .optional(),
    loggedAt: z.coerce.date().optional(),
  })
  .strict()

export type CreateWorklogInput = z.infer<typeof createWorklogBodySchema>
