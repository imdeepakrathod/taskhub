import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'

import app from '../../app.js'
import { REFRESH_TOKEN_COOKIE } from '../../common/utils/authCookies.js'
import { getCookiePair } from '../../tests/testCookies.js'

const credentials = {
  name: 'Deepak Rathod',
  email: 'deepak.profile@example.com',
  password: 'OldPassword1234!',
}

describe('Auth Profile, Password & Sessions API', () => {
  let accessToken = ''
  let firstSessionCookie = ''

  beforeEach(async () => {
    await request(app).post('/api/v1/auth/register').send(credentials)

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    })

    accessToken = loginRes.body.data.accessToken
    firstSessionCookie = getCookiePair(loginRes.headers['set-cookie'], REFRESH_TOKEN_COOKIE)
  })

  it('updates authenticated user display name via PATCH /api/v1/auth/me and validates input', async () => {
    const unauth = await request(app).patch('/api/v1/auth/me').send({ name: 'New Name' })
    expect(unauth.status).toBe(401)

    const invalid = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'A' })
    expect(invalid.status).toBe(400)

    const res = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Deepak Senior Eng' })

    expect(res.status).toBe(200)
    expect(res.body.data.user.name).toBe('Deepak Senior Eng')
    expect(res.body.data.user.email).toBe(credentials.email)
    expect(res.body.data.user).not.toHaveProperty('passwordHash')
  })

  it('verifies current password, revokes prior sessions, and rotates cookie on PATCH /api/v1/auth/password', async () => {
    // Open a second device session
    const secondLogin = await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    })
    const secondDeviceCookie = getCookiePair(
      secondLogin.headers['set-cookie'],
      REFRESH_TOKEN_COOKIE,
    )

    const wrongCurrent = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: 'WrongPassword1234!',
        newPassword: 'BrandNewPassword1234!',
      })
    expect(wrongCurrent.status).toBe(401)
    expect(wrongCurrent.body.error.code).toBe('INVALID_CURRENT_PASSWORD')

    const samePass = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: credentials.password,
        newPassword: credentials.password,
      })
    expect(samePass.status).toBe(400)

    const changeRes = await request(app)
      .patch('/api/v1/auth/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: credentials.password,
        newPassword: 'BrandNewPassword1234!',
      })

    expect(changeRes.status).toBe(200)
    expect(changeRes.body.data.accessToken.split('.')).toHaveLength(3)
    const rotatedCookie = getCookiePair(changeRes.headers['set-cookie'], REFRESH_TOKEN_COOKIE)

    // Active caller's newly rotated refresh cookie works cleanly
    const validRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [rotatedCookie])
    expect(validRefresh.status).toBe(200)

    // Old device refresh cookies are now revoked
    const oldRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [firstSessionCookie])
    expect(oldRefresh.status).toBe(401)

    const secondRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [secondDeviceCookie])
    expect(secondRefresh.status).toBe(401)

    // Old password rejected, new password works
    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    })
    expect(oldLogin.status).toBe(401)

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: 'BrandNewPassword1234!',
    })
    expect(newLogin.status).toBe(200)
  })

  it('tracks active session count and revokes all active sessions via POST /api/v1/auth/logout-all', async () => {
    await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    })

    const sessionsRes = await request(app)
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${accessToken}`)

    expect(sessionsRes.status).toBe(200)
    expect(sessionsRes.body.data.activeSessionsCount).toBe(2)

    const logoutAllRes = await request(app)
      .post('/api/v1/auth/logout-all')
      .set('Authorization', `Bearer ${accessToken}`)

    expect(logoutAllRes.status).toBe(200)
    expect(logoutAllRes.body.data.revokedSessionsCount).toBe(2)

    const afterRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [firstSessionCookie])
    expect(afterRefresh.status).toBe(401)

    const sessionsAfter = await request(app)
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${accessToken}`)
    expect(sessionsAfter.status).toBe(200)
    expect(sessionsAfter.body.data.activeSessionsCount).toBe(0)
  })
})
