import type { Request, Response } from 'express'

import { ForbiddenError } from '../../common/errors/httpErrors.js'

import type { CreateWorklogInput } from './worklogs.schema.js'
import { createWorklog, deleteWorklog, listWorklogs } from './worklogs.service.js'

type CreateWorklogRequest = Request<Record<string, string>, unknown, CreateWorklogInput>

export async function createWorklogController(
  req: CreateWorklogRequest,
  res: Response,
): Promise<void> {
  if (!req.user) {
    throw new ForbiddenError('Authentication required', 'UNAUTHENTICATED')
  }

  const taskId = req.params.taskId as string
  const result = await createWorklog(taskId, req.user.id, req.body)

  res.status(201).json({
    status: 'success',
    data: result,
  })
}

export async function listWorklogsController(req: Request, res: Response): Promise<void> {
  const taskId = req.params.taskId as string
  const result = await listWorklogs(taskId)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}

export async function deleteWorklogController(req: Request, res: Response): Promise<void> {
  if (!req.user || !req.membership) {
    throw new ForbiddenError('Authentication required', 'UNAUTHENTICATED')
  }

  const worklogId = req.params.worklogId as string
  const result = await deleteWorklog(worklogId, req.user.id, req.membership.role)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}
