import request from 'supertest'
import { describe, expect, it } from 'vitest'

import app from '../../app.js'

const registerEndpoint = '/api/v1/auth/register'
const loginEndpoint = '/api/v1/auth/login'
const workspacesEndpoint = '/api/v1/workspaces'
const demoCredentialValue = 'xK8!uR3@qN6#'

async function createAuthenticatedUser(name: string, email: string) {
  const password = demoCredentialValue
  await request(app).post(registerEndpoint).send({ name, email, password })

  const loginResponse = await request(app).post(loginEndpoint).send({ email, password })
  if (loginResponse.status !== 200) {
    throw new Error('Failed to authenticate test user')
  }

  return {
    accessToken: loginResponse.body.data.accessToken as string,
    user: loginResponse.body.data.user as { id: string; email: string },
  }
}

describe('Workspace Overview & Global Activity API Integration Tests', () => {
  it('computes cross-project KPIs, overdue tasks, blockers, logged time, and enriched workspace activity', async () => {
    const auth = await createAuthenticatedUser('Overview Lead', 'overview@example.com')

    const wsRes = await request(app)
      .post(workspacesEndpoint)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Command Center WS' })
    const workspaceId = wsRes.body.data.workspace.id as string

    // Project 1 & Project 2
    const p1Res = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Core API' })
    const project1Id = p1Res.body.data.project.id as string

    const p2Res = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/projects`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Web Dashboard' })
    const project2Id = p2Res.body.data.project.id as string

    const pastDueDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()

    // Create 2 tasks in Project 1 (1 DONE, 1 overdue TODO blocked by an IN_PROGRESS task in same project? Wait - let's use P1 tasks)
    const blockerRes = await request(app)
      .post(`/api/v1/projects/${project1Id}/tasks`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ title: 'Setup DB', status: 'IN_PROGRESS', estimatedMinutes: 120 })
    const blockerTaskId = blockerRes.body.data.task.id as string

    const blockedRes = await request(app)
      .post(`/api/v1/projects/${project1Id}/tasks`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ title: 'Ship Endpoints', status: 'TODO', dueDate: pastDueDate, estimatedMinutes: 60 })
    const blockedTaskId = blockedRes.body.data.task.id as string

    await request(app)
      .post(`/api/v1/tasks/${blockedTaskId}/dependencies`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: blockerTaskId })

    // Completed task in Project 2
    await request(app)
      .post(`/api/v1/projects/${project2Id}/tasks`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ title: 'Build Navbar', status: 'DONE', estimatedMinutes: 90 })

    // Log 45 mins on blockerTask
    await request(app)
      .post(`/api/v1/tasks/${blockerTaskId}/worklogs`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ durationMinutes: 45, description: 'Initial schema' })

    // Fetch workspace overview
    const overviewRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/overview`)
      .set('Authorization', `Bearer ${auth.accessToken}`)

    expect(overviewRes.status).toBe(200)
    const overview = overviewRes.body.data.overview
    expect(overview.summary).toEqual({
      totalProjects: 2,
      totalMembers: 1,
      totalTasks: 3,
      openTasks: 2,
      completedTasks: 1,
      completionPercentage: 33,
      overdueTasks: 1,
      blockedTasks: 1,
      totalEstimatedMinutes: 270,
      totalLoggedMinutes: 45,
    })

    expect(overview.projectsHealth).toHaveLength(2)
    const coreProj = overview.projectsHealth.find((p: { id: string }) => p.id === project1Id)
    expect(coreProj).toMatchObject({
      name: 'Core API',
      totalTasks: 2,
      openTasks: 2,
      completedTasks: 0,
      completionPercentage: 0,
      overdueTasks: 1,
      blockedTasks: 1,
    })

    expect(overview.needsAttention).toHaveLength(1)
    expect(overview.needsAttention[0]).toMatchObject({
      id: blockedTaskId,
      title: 'Ship Endpoints',
      status: 'TODO',
      isOverdue: true,
      blockerCount: 1,
      project: { id: project1Id, name: 'Core API' },
    })

    expect(overview.recentActivities.length).toBeGreaterThan(0)
    expect(overview.recentActivities[0].project).toBeDefined()

    // Check enriched project info on global /activity endpoint
    const activityRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/activity`)
      .set('Authorization', `Bearer ${auth.accessToken}`)

    expect(activityRes.status).toBe(200)
    expect(activityRes.body.data.activities[0].project).toHaveProperty('name')
  })

  it('denies access to workspace overview for non-members', async () => {
    const owner = await createAuthenticatedUser('WS Owner', 'wsowner@example.com')
    const outsider = await createAuthenticatedUser('WS Outsider', 'wsoutsider@example.com')

    const wsRes = await request(app)
      .post(workspacesEndpoint)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ name: 'Private WS' })
    const workspaceId = wsRes.body.data.workspace.id as string

    const res = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/overview`)
      .set('Authorization', `Bearer ${outsider.accessToken}`)

    expect(res.status).toBe(403)
  })
})
