import { z } from 'zod'

export const addDependencyBodySchema = z
  .object({
    blockingTaskId: z.string().uuid('Invalid blocking task ID'),
  })
  .strict()

export type AddDependencyInput = z.infer<typeof addDependencyBodySchema>
