import request from 'supertest'
import { describe, expect, it } from 'vitest'

import app from '../../app.js'

const registerEndpoint = '/api/v1/auth/register'
const loginEndpoint = '/api/v1/auth/login'
const workspacesEndpoint = '/api/v1/workspaces'
const demoCredentialValue = 'xK8!uR3@qN6#'

async function createAuthenticatedUser(name = 'Test User', email = 'subtask-user@example.com') {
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

async function setupTaskWithUser() {
  const auth = await createAuthenticatedUser('Subtask Owner', 'subtask-owner@example.com')

  const wsRes = await request(app)
    .post(workspacesEndpoint)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ name: 'Subtask Workspace' })

  const workspace = wsRes.body.data.workspace as { id: string }

  const projRes = await request(app)
    .post(`/api/v1/workspaces/${workspace.id}/projects`)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ name: 'Subtask Project' })

  const project = projRes.body.data.project as { id: string }

  const taskRes = await request(app)
    .post(`/api/v1/projects/${project.id}/tasks`)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ title: 'Parent Task' })

  const task = taskRes.body.data.task as { id: string }

  return { auth, workspace, project, task }
}

function subtasksUrl(taskId: string) {
  return `/api/v1/tasks/${taskId}/subtasks`
}

describe('Subtasks API Integration Tests', () => {
  describe('POST /api/v1/tasks/:taskId/subtasks', () => {
    it('creates subtasks with auto-incremented position and summary', async () => {
      const { auth, task } = await setupTaskWithUser()

      const res1 = await request(app)
        .post(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ title: 'Design Prisma model' })

      expect(res1.status).toBe(201)
      expect(res1.body.data.subtask).toMatchObject({
        title: 'Design Prisma model',
        completed: false,
        position: 0,
        taskId: task.id,
      })
      expect(res1.body.data.summary).toEqual({
        total: 1,
        completed: 0,
        progressPercent: 0,
      })

      const res2 = await request(app)
        .post(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ title: 'Write unit tests' })

      expect(res2.status).toBe(201)
      expect(res2.body.data.subtask.position).toBe(1)
      expect(res2.body.data.summary.total).toBe(2)
    })

    it('rejects empty subtask title with validation error', async () => {
      const { auth, task } = await setupTaskWithUser()

      const res = await request(app)
        .post(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ title: '   ' })

      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    })

    it('denies access to users outside the workspace', async () => {
      const { task } = await setupTaskWithUser()
      const outsider = await createAuthenticatedUser('Outsider', 'outsider-sub@example.com')

      const res = await request(app)
        .post(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${outsider.accessToken}`)
        .send({ title: 'Unauthorized step' })

      expect(res.status).toBe(403)
    })
  })

  describe('GET / PATCH / DELETE /api/v1/tasks/:taskId/subtasks', () => {
    it('lists, toggles completion, renames, and deletes subtasks accurately', async () => {
      const { auth, project, task } = await setupTaskWithUser()

      const s1 = await request(app)
        .post(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ title: 'Step 1' })

      const s2 = await request(app)
        .post(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ title: 'Step 2' })

      const sub1Id = s1.body.data.subtask.id as string
      const sub2Id = s2.body.data.subtask.id as string

      // Toggle completion on first subtask -> 50% progress
      const toggleRes = await request(app)
        .patch(`${subtasksUrl(task.id)}/${sub1Id}`)
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ completed: true, title: 'Step 1 (Done)' })

      expect(toggleRes.status).toBe(200)
      expect(toggleRes.body.data.subtask.completed).toBe(true)
      expect(toggleRes.body.data.subtask.title).toBe('Step 1 (Done)')
      expect(toggleRes.body.data.summary).toEqual({
        total: 2,
        completed: 1,
        progressPercent: 50,
      })

      // List returns ordered subtasks
      const listRes = await request(app)
        .get(subtasksUrl(task.id))
        .set('Authorization', `Bearer ${auth.accessToken}`)

      expect(listRes.status).toBe(200)
      expect(listRes.body.data.subtasks).toHaveLength(2)
      expect(listRes.body.data.subtasks[0].id).toBe(sub1Id)

      // Cross-task isolation check: cannot update subtask from another task's route
      const otherTaskRes = await request(app)
        .post(`/api/v1/projects/${project.id}/tasks`)
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ title: 'Other Task' })
      const otherTaskId = otherTaskRes.body.data.task.id as string

      const crossRes = await request(app)
        .patch(`${subtasksUrl(otherTaskId)}/${sub1Id}`)
        .set('Authorization', `Bearer ${auth.accessToken}`)
        .send({ completed: false })

      expect(crossRes.status).toBe(404)

      // Delete uncompleted subtask -> summary updates to 100% (1/1)
      const delRes = await request(app)
        .delete(`${subtasksUrl(task.id)}/${sub2Id}`)
        .set('Authorization', `Bearer ${auth.accessToken}`)

      expect(delRes.status).toBe(200)
      expect(delRes.body.data.summary).toEqual({
        total: 1,
        completed: 1,
        progressPercent: 100,
      })
    })
  })
})
