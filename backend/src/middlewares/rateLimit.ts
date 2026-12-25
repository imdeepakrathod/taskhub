import type { Request, Response } from 'express'
import { rateLimit, type RateLimitRequestHandler } from 'express-rate-limit'

import { env } from '../config/env.js'

export type RateLimiterOptions = {
  windowMs: number
  limit: number
  message: string
  skipInTest?: boolean
}

/** Create a rate limiter emitting standard RateLimit headers and TaskHub's error envelope. */
export function createRateLimiter({
  windowMs,
  limit,
  message,
  skipInTest = true,
}: RateLimiterOptions): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => skipInTest && env.NODE_ENV === 'test',
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        status: 'error',
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
        },
      })
    },
  })
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000

/** Strict brute-force limiter for login and registration endpoints. */
export const authRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 20,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
})

/** Tighter quota for multipart file uploads before Multer touches disk. */
export const uploadRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 30,
  message: 'Too many file uploads. Please wait before uploading more attachments.',
})

/** Baseline protection for all authenticated /api/v1 endpoints. */
export const apiRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 300,
  message: 'Too many API requests. Please slow down and try again shortly.',
})
