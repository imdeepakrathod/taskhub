import { Router } from 'express'

import { asyncHandler } from '../../common/utils/asyncHandler.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { authorizeTaskAccess } from '../../middlewares/authorize.js'
import { validateBody } from '../../middlewares/validate.js'

import {
  createWorklogController,
  deleteWorklogController,
  listWorklogsController,
} from './worklogs.controller.js'
import { createWorklogBodySchema } from './worklogs.schema.js'

const worklogsRouter = Router({ mergeParams: true })

// All worklog operations require authentication + workspace task access
worklogsRouter.use(authenticate, authorizeTaskAccess())

worklogsRouter.post(
  '/',
  validateBody(createWorklogBodySchema),
  asyncHandler(createWorklogController),
)

worklogsRouter.get('/', asyncHandler(listWorklogsController))

worklogsRouter.delete('/:worklogId', asyncHandler(deleteWorklogController))

export default worklogsRouter
