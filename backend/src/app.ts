import compression from 'compression'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import helmet from 'helmet'
import path from 'node:path'
import swaggerUi from 'swagger-ui-express'

import { NotFoundError } from './common/errors/httpErrors.js'
import { asyncHandler } from './common/utils/asyncHandler.js'
import { prisma } from './config/database.js'
import { env } from './config/env.js'
import { openApiDocument } from './config/openapi.js'
import { errorHandler } from './middlewares/errorHandler.js'
import authRouter from './modules/auth/auth.routes.js'
import cookieParser from 'cookie-parser'
import workspacesRouter from './modules/workspaces/workspaces.routes.js'
import projectsRouter from './modules/projects/projects.routes.js'
import tasksRouter from './modules/tasks/tasks.routes.js'
import membersRouter from './modules/members/members.routes.js'
import commentsRouter from './modules/comments/comments.routes.js'
import { taskLabelsRouter, workspaceLabelsRouter } from './modules/labels/labels.routes.js'
import {
  projectActivityRouter,
  workspaceActivityRouter,
} from './modules/activity/activity.routes.js'
import searchRouter from './modules/search/search.routes.js'
import attachmentsRouter from './modules/attachments/attachments.routes.js'
import dependenciesRouter from './modules/dependencies/dependencies.routes.js'
import notificationsRouter from './modules/notifications/notifications.routes.js'
import subtasksRouter from './modules/subtasks/subtasks.routes.js'
import worklogsRouter from './modules/worklogs/worklogs.routes.js'
import { getMyTasksController } from './modules/tasks/tasks.controller.js'
import { authenticate } from './middlewares/authenticate.js'
import { authorizeWorkspaceMember } from './middlewares/authorize.js'
import { apiRateLimiter } from './middlewares/rateLimit.js'

const app = express()

// Respect first reverse-proxy hop (Render/Nginx) so rate-limit IPs track real clients
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1)
}

app.disable('x-powered-by')

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
)

app.use(compression())
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
  })
})

app.get('/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    res.status(200).json({
      status: 'ready',
      database: 'connected',
    })
  } catch {
    res.status(503).json({
      status: 'not_ready',
      database: 'disconnected',
    })
  }
})

app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))

app.get('/api/docs.json', (_req, res) => {
  res.status(200).json(openApiDocument)
})

app.use(
  '/api/docs',
  (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;",
    )
    next()
  },
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, {
    customSiteTitle: 'TaskHub API Docs',
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
)

app.use('/api/v1', apiRateLimiter)

app.use('/api/v1/auth', authRouter)
app.use('/api/v1/workspaces', workspacesRouter)
app.use('/api/v1/workspaces/:workspaceId/projects', projectsRouter)
app.use('/api/v1/workspaces/:workspaceId/members', membersRouter)
app.use('/api/v1/workspaces/:workspaceId/labels', workspaceLabelsRouter)
app.use('/api/v1/workspaces/:workspaceId/activity', workspaceActivityRouter)
app.use('/api/v1/projects/:projectId/tasks', tasksRouter)
app.use('/api/v1/projects/:projectId/activity', projectActivityRouter)
app.use('/api/v1/tasks/:taskId/comments', commentsRouter)
app.use('/api/v1/tasks/:taskId/dependencies', dependenciesRouter)
app.use('/api/v1/tasks/:taskId/labels', taskLabelsRouter)
app.use('/api/v1/tasks/:taskId/subtasks', subtasksRouter)
app.use('/api/v1/tasks/:taskId/worklogs', worklogsRouter)
app.use('/api/v1/workspaces/:workspaceId/search', searchRouter)
app.use('/api/v1/tasks/:taskId/attachments', attachmentsRouter)
app.use('/api/v1/workspaces/:workspaceId/notifications', notificationsRouter)
app.get(
  '/api/v1/workspaces/:workspaceId/my-tasks',
  authenticate,
  authorizeWorkspaceMember(),
  asyncHandler(getMyTasksController),
)

app.use((_req, _res, next) => {
  next(new NotFoundError('Route not found', 'ROUTE_NOT_FOUND'))
})

app.use(errorHandler)

export default app
