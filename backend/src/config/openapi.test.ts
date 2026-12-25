import request from 'supertest'
import { describe, expect, it } from 'vitest'

import app from '../app.js'

describe('OpenAPI & System Endpoints', () => {
  it('serves the OpenAPI 3.0.3 JSON specification at /api/docs.json with bearerAuth and core paths', async () => {
    const res = await request(app).get('/api/docs.json')

    expect(res.status).toBe(200)
    expect(res.body.openapi).toBe('3.0.3')
    expect(res.body.info.title).toBe('TaskHub Enterprise API')
    expect(res.body.components.securitySchemes.bearerAuth).toBeDefined()
    expect(res.body.paths['/api/v1/auth/login']).toBeDefined()
    expect(res.body.paths['/api/v1/workspaces/{workspaceId}/overview']).toBeDefined()
    expect(res.body.paths['/api/v1/tasks/{taskId}/dependencies']).toBeDefined()
  })

  it('serves interactive Swagger UI HTML at /api/docs/', async () => {
    const res = await request(app).get('/api/docs/')

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.text).toContain('TaskHub API Docs')
    expect(res.text).toContain('id="swagger-ui"')
    expect(res.headers['content-security-policy']).toContain("'unsafe-inline'")
  })

  it('exposes /health liveness probe cleanly', async () => {
    const res = await request(app).get('/health')

    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(typeof res.body.uptime).toBe('number')
  })
})
