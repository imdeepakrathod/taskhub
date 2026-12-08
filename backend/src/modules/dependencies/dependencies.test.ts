import request from 'supertest'
import { describe, expect, it } from 'vitest'

import app from '../../app.js'

const registerEndpoint = '/api/v1/auth/register'
const loginEndpoint = '/api/v1/auth/login'
const workspacesEndpoint = '/api/v1/workspaces'
const demoCredentialValue = 'xK8!uR3@qN6#'

async function createAuthenticatedUser(name = 'DAG User', email = 'dag-user@example.com') {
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

async function setupProjectWithTasks() {
  const auth = await createAuthenticatedUser()

  const wsRes = await request(app)
    .post(workspacesEndpoint)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ name: 'DAG Workspace' })
  const workspace = wsRes.body.data.workspace as { id: string }

  const projRes = await request(app)
    .post(`/api/v1/workspaces/${workspace.id}/projects`)
    .set('Authorization', `Bearer ${auth.accessToken}`)
    .send({ name: 'DAG Project' })
  const project = projRes.body.data.project as { id: string }

  const createTask = async (title: string) => {
    const res = await request(app)
      .post(`/api/v1/projects/${project.id}/tasks`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ title })
    return res.body.data.task as { id: string; title: string }
  }

  return { auth, workspace, project, createTask }
}

function depUrl(taskId: string) {
  return `/api/v1/tasks/${taskId}/dependencies`
}

describe('Task Dependencies & DFS Cycle Detection Tests', () => {
  it('adds, lists bidirectionally, and removes valid dependencies', async () => {
    const { auth, createTask } = await setupProjectWithTasks()
    const taskA = await createTask('Deploy Backend')
    const taskB = await createTask('Fix Auth Cookie Bug')

    // Task A is blocked by Task B
    const addRes = await request(app)
      .post(depUrl(taskA.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskB.id })

    expect(addRes.status).toBe(201)
    expect(addRes.body.data.blockedBy).toHaveLength(1)
    expect(addRes.body.data.blockedBy[0].task.id).toBe(taskB.id)

    // Verify bidirectional "blocking" view on Task B
    const listBRes = await request(app)
      .get(depUrl(taskB.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)

    expect(listBRes.status).toBe(200)
    expect(listBRes.body.data.blocking).toHaveLength(1)
    expect(listBRes.body.data.blocking[0].task.id).toBe(taskA.id)

    // Delete dependency link
    const delRes = await request(app)
      .delete(`${depUrl(taskA.id)}/${taskB.id}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)

    expect(delRes.status).toBe(200)
    expect(delRes.body.data.blockedBy).toHaveLength(0)
  })

  it('rejects self-dependencies and cross-project dependencies', async () => {
    const { auth, workspace, createTask } = await setupProjectWithTasks()
    const taskA = await createTask('Task A')

    // Self-dependency check
    const selfRes = await request(app)
      .post(depUrl(taskA.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskA.id })

    expect(selfRes.status).toBe(400)
    expect(selfRes.body.error.code).toBe('SELF_DEPENDENCY')

    // Cross-project task check
    const proj2Res = await request(app)
      .post(`/api/v1/workspaces/${workspace.id}/projects`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ name: 'Second Project' })
    const proj2Id = proj2Res.body.data.project.id as string

    const otherTaskRes = await request(app)
      .post(`/api/v1/projects/${proj2Id}/tasks`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ title: 'Other Project Task' })
    const otherTaskId = otherTaskRes.body.data.task.id as string

    const crossRes = await request(app)
      .post(depUrl(taskA.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: otherTaskId })

    expect(crossRes.status).toBe(400)
    expect(crossRes.body.error.code).toBe('CROSS_PROJECT_DEPENDENCY')
  })

  it('prevents direct and transitive circular dependencies via DFS while allowing valid diamond DAGs', async () => {
    const { auth, createTask } = await setupProjectWithTasks()
    const taskA = await createTask('Task A')
    const taskB = await createTask('Task B')
    const taskC = await createTask('Task C')
    const taskD = await createTask('Task D')

    // Chain: A blocked by B, B blocked by C
    await request(app)
      .post(depUrl(taskA.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskB.id })

    await request(app)
      .post(depUrl(taskB.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskC.id })

    // Direct 2-node cycle attempt: B blocked by A -> reject
    const directCycle = await request(app)
      .post(depUrl(taskB.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskA.id })

    expect(directCycle.status).toBe(400)
    expect(directCycle.body.error.code).toBe('CIRCULAR_DEPENDENCY')

    // Transitive 3-node cycle attempt: C blocked by A -> reject
    const transitiveCycle = await request(app)
      .post(depUrl(taskC.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskA.id })

    expect(transitiveCycle.status).toBe(400)
    expect(transitiveCycle.body.error.code).toBe('CIRCULAR_DEPENDENCY')

    // Valid Diamond DAG: A also blocked by D, and D blocked by C (reuses shared ancestor C without cycle)
    const diamond1 = await request(app)
      .post(depUrl(taskA.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskD.id })
    expect(diamond1.status).toBe(201)

    const diamond2 = await request(app)
      .post(depUrl(taskD.id))
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ blockingTaskId: taskC.id })
    expect(diamond2.status).toBe(201)
  })

  it('denies dependency access to non-workspace outsiders', async () => {
    const { createTask } = await setupProjectWithTasks()
    const taskA = await createTask('Private Task')
    const outsider = await createAuthenticatedUser('Outsider', 'outsider-dag@example.com')

    const res = await request(app)
      .get(depUrl(taskA.id))
      .set('Authorization', `Bearer ${outsider.accessToken}`)

    expect(res.status).toBe(403)
  })
})
