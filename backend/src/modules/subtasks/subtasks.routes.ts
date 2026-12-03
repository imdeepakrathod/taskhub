import { Router } from 'express'

import { asyncHandler } from '../../common/utils/asyncHandler.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { authorizeTaskAccess } from '../../middlewares/authorize.js'
import { validateBody } from '../../middlewares/validate.js'

import {
  createSubtaskController,
  deleteSubtaskController,
  listSubtasksController,
  updateSubtaskController,
} from './subtasks.controller.js'
import { createSubtaskBodySchema, updateSubtaskBodySchema } from './subtasks.schema.js'

const subtasksRouter = Router({ mergeParams: true })

// All subtask operations require authentication + workspace task access
subtasksRouter.use(authenticate, authorizeTaskAccess())

subtasksRouter.get('/', asyncHandler(listSubtasksController))

subtasksRouter.post(
  '/',
  validateBody(createSubtaskBodySchema),
  asyncHandler(createSubtaskController),
)

subtasksRouter.patch(
  '/:subtaskId',
  validateBody(updateSubtaskBodySchema),
  asyncHandler(updateSubtaskController),
)

subtasksRouter.delete('/:subtaskId', asyncHandler(deleteSubtaskController))

export default subtasksRouter
