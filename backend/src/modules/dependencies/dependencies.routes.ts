import { Router } from 'express'

import { asyncHandler } from '../../common/utils/asyncHandler.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { authorizeTaskAccess } from '../../middlewares/authorize.js'
import { validateBody } from '../../middlewares/validate.js'

import {
  addDependencyController,
  listDependenciesController,
  removeDependencyController,
} from './dependencies.controller.js'
import { addDependencyBodySchema } from './dependencies.schema.js'

const dependenciesRouter = Router({ mergeParams: true })

// All dependency routes require authentication + workspace membership via task
dependenciesRouter.use(authenticate, authorizeTaskAccess())

dependenciesRouter.get('/', asyncHandler(listDependenciesController))

dependenciesRouter.post(
  '/',
  validateBody(addDependencyBodySchema),
  asyncHandler(addDependencyController),
)

dependenciesRouter.delete('/:blockingTaskId', asyncHandler(removeDependencyController))

export default dependenciesRouter
