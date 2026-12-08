import type { Request, Response } from 'express'

import { ForbiddenError } from '../../common/errors/httpErrors.js'

import type { AddDependencyInput } from './dependencies.schema.js'
import { addDependency, listDependencies, removeDependency } from './dependencies.service.js'

type AddDependencyRequest = Request<Record<string, string>, unknown, AddDependencyInput>

export async function listDependenciesController(req: Request, res: Response): Promise<void> {
  const taskId = req.params.taskId as string
  const result = await listDependencies(taskId)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}

export async function addDependencyController(
  req: AddDependencyRequest,
  res: Response,
): Promise<void> {
  if (!req.user) {
    throw new ForbiddenError('Authentication required', 'UNAUTHENTICATED')
  }

  const taskId = req.params.taskId as string
  const result = await addDependency(taskId, req.user.id, req.body)

  res.status(201).json({
    status: 'success',
    data: result,
  })
}

export async function removeDependencyController(req: Request, res: Response): Promise<void> {
  const taskId = req.params.taskId as string
  const blockingTaskId = req.params.blockingTaskId as string
  const result = await removeDependency(taskId, blockingTaskId)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}
