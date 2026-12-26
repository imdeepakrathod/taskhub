import { Router } from 'express'

import { asyncHandler } from '../../common/utils/asyncHandler.js'
import { authenticate } from '../../middlewares/authenticate.js'
import { authRateLimiter } from '../../middlewares/rateLimit.js'
import { validateBody } from '../../middlewares/validate.js'

import {
  changePasswordController,
  getSessionsController,
  loginController,
  logoutAllController,
  logoutController,
  refreshController,
  registerController,
  updateProfileController,
} from './auth.controller.js'
import {
  changePasswordBodySchema,
  loginBodySchema,
  registerBodySchema,
  updateProfileBodySchema,
} from './auth.schema.js'

const authRouter = Router()

authRouter.post(
  '/register',
  authRateLimiter,
  validateBody(registerBodySchema),
  asyncHandler(registerController),
)

authRouter.post(
  '/login',
  authRateLimiter,
  validateBody(loginBodySchema),
  asyncHandler(loginController),
)

authRouter.post('/refresh', asyncHandler(refreshController))

authRouter.post('/logout', asyncHandler(logoutController))

authRouter.post('/logout-all', authenticate, asyncHandler(logoutAllController))

authRouter.get('/me', authenticate, (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      user: req.user,
    },
  })
})

authRouter.patch(
  '/me',
  authenticate,
  validateBody(updateProfileBodySchema),
  asyncHandler(updateProfileController),
)

authRouter.patch(
  '/password',
  authRateLimiter,
  authenticate,
  validateBody(changePasswordBodySchema),
  asyncHandler(changePasswordController),
)

authRouter.get('/sessions', authenticate, asyncHandler(getSessionsController))

export default authRouter
