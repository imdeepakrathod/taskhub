import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'

import { createRateLimiter } from './rateLimit.js'

describe('Rate Limiting Middleware', () => {
  it('allows requests up to the limit, emits draft-8 RateLimit headers, and returns 429 RATE_LIMIT_EXCEEDED once exceeded', async () => {
    const testApp = express()
    const strictLimiter = createRateLimiter({
      windowMs: 60_000,
      limit: 2,
      message: 'Rate limit exceeded for test route',
      skipInTest: false,
    })

    testApp.get('/limited', strictLimiter, (_req, res) => {
      res.status(200).json({ status: 'success' })
    })

    const first = await request(testApp).get('/limited')
    expect(first.status).toBe(200)
    expect(first.headers['ratelimit']).toBeDefined()
    expect(first.headers['ratelimit-policy']).toBeDefined()

    const second = await request(testApp).get('/limited')
    expect(second.status).toBe(200)

    const blocked = await request(testApp).get('/limited')
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual({
      status: 'error',
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Rate limit exceeded for test route',
      },
    })
  })
})
