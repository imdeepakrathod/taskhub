import type { Request, Response } from 'express'

import { ForbiddenError } from '../../common/errors/httpErrors.js'

import type { CreateSubtaskInput, UpdateSubtaskInput } from './subtasks.schema.js'
import { createSubtask, deleteSubtask, listSubtasks, updateSubtask } from './subtasks.service.js'

type CreateSubtaskRequest = Request<Record<string, string>, unknown, CreateSubtaskInput>
type UpdateSubtaskRequest = Request<Record<string, string>, unknown, UpdateSubtaskInput>

export async function createSubtaskController(
  req: CreateSubtaskRequest,
  res: Response,
): Promise<void> {
  if (!req.user) {
    throw new ForbiddenError('Authentication required', 'UNAUTHENTICATED')
  }

  const taskId = req.params.taskId as string
  const result = await createSubtask(taskId, req.user.id, req.body)

  res.status(201).json({
    status: 'success',
    data: result,
  })
}

export async function listSubtasksController(req: Request, res: Response): Promise<void> {
  const taskId = req.params.taskId as string
  const result = await listSubtasks(taskId)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}

export async function updateSubtaskController(
  req: UpdateSubtaskRequest,
  res: Response,
): Promise<void> {
  if (!req.user) {
    throw new ForbiddenError('Authentication required', 'UNAUTHENTICATED')
  }

  const taskId = req.params.taskId as string
  const subtaskId = req.params.subtaskId as string
  const result = await updateSubtask(taskId, subtaskId, req.user.id, req.body)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}

export async function deleteSubtaskController(req: Request, res: Response): Promise<void> {
  const taskId = req.params.taskId as string
  const subtaskId = req.params.subtaskId as string
  const result = await deleteSubtask(taskId, subtaskId)

  res.status(200).json({
    status: 'success',
    data: result,
  })
}
