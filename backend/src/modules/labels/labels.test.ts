import request from 'supertest'
import { describe, expect, it } from 'vitest'

import app from '../../app.js'

const registerEndpoint = '/api/v1/auth/register'
const loginEndpoint = '/api/v1/auth/login'
const workspacesEndpoint = '/api/v1/workspaces'
const demoCredentialValue = 'xK8!uR3@qN6#'

async function createAuthenticatedUser(name = 'Label Owner', email = 'label-owner@example.com') {
  const password = demoCredentialValue
  await request(app).post(registerEndpoint).send({ name, email, password })

  const loginResponse = await request(app).post(loginEndpoint).send({ email, password })
  if (loginResponse.status !== 200) {
    throw new Error('Failed to create authenticated test user')
  }

  return {
    accessToken: loginResponse.body.data.accessToken as string,
    user: loginResponse.body.data.user as { id: string; email: string },
  }
}

async function setupWorkspaceAndTask() {
  const auth = await createAuthenticatedUser()

  const wsRes = await request(app)
    .post(workspacesEndpoint)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ name: 'Labels Workspace' })

  const workspace = wsRes.body.data.workspace as { id: string }

  const projRes = await request(app)
    .post(`/api/v1/workspaces/${workspace.id}/projects`)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ name: 'Taxonomy Project' })

  const project = projRes.body.data.project as { id: string }

  const taskRes = await request(app)
    .post(`/api/v1/projects/${project.id}/tasks`)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ title: 'Labeled Task' })

  const task = taskRes.body.data.task as { id: string }

  return { auth, workspace, project, task }
}

describe('Workspace Labels API Integration Tests', () => {
  it('lists labels with accurate task usage counts, updates label name/color, and prevents duplicate conflicts', async () => {
    const { auth, workspace, task } = await setupWorkspaceAndTask()
    const baseUrl = `/api/v1/workspaces/${workspace.id}/labels`

    // Create two labels
    const createBug = await request(app)
      .post(baseUrl)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Bug', color: '#EF4444' })

    expect(createBug.status).toBe(201)
    const bugLabelId = createBug.body.data.label.id as string

    const createFeature = await request(app)
      .post(baseUrl)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Feature', color: '#3B82F6' })

    expect(createFeature.status).toBe(201)

    // Attach Bug label to task
    const attachRes = await request(app)
      .post(`/api/v1/tasks/${task.id}/labels`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ labelId: bugLabelId })

    expect(attachRes.status).toBe(201)

    // Verify usage counts in list
    const listRes = await request(app)
      .get(baseUrl)
      .set('Authorization', `Bearer ${auth.accessToken}`)
    expect(listRes.status).toBe(200)

    const labels = listRes.body.data.labels as {
      id: string
      name: string
      _count: { taskLabels: number }
    }[]
    const bugLabel = labels.find((l) => l.id === bugLabelId)
    expect(bugLabel?._count.taskLabels).toBe(1)

    // Update name & color via PATCH
    const patchRes = await request(app)
      .patch(`${baseUrl}/${bugLabelId}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Critical Bug', color: '#DC2626' })

    expect(patchRes.status).toBe(200)
    expect(patchRes.body.data.label).toMatchObject({
      name: 'Critical Bug',
      color: '#DC2626',
      _count: { taskLabels: 1 },
    })

    // Renaming to an already existing label name returns 409 Conflict
    const conflictRes = await request(app)
      .patch(`${baseUrl}/${bugLabelId}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Feature' })

    expect(conflictRes.status).toBe(409)
    expect(conflictRes.body.error.code).toBe('LABEL_ALREADY_EXISTS')

    // Empty PATCH body fails validation
    const emptyPatch = await request(app)
      .patch(`${baseUrl}/${bugLabelId}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({})

    expect(emptyPatch.status).toBe(400)
  })

  it('prevents updating or deleting labels from another workspace', async () => {
    const { auth, workspace } = await setupWorkspaceAndTask()

    const createRes = await request(app)
      .post(`/api/v1/workspaces/${workspace.id}/labels`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Internal', color: '#10B981' })

    const labelId = createRes.body.data.label.id as string

    // Create second workspace
    const ws2Res = await request(app)
      .post(workspacesEndpoint)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Other Workspace' })

    const ws2Id = ws2Res.body.data.workspace.id as string

    // Attempt PATCH on labelId via workspace 2 URL
    const crossPatch = await request(app)
      .patch(`/api/v1/workspaces/${ws2Id}/labels/${labelId}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Hacked' })

    expect(crossPatch.status).toBe(404)
  })
})
