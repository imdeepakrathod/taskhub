type SchemaObject = Record<string, unknown>

const uuidParam = (name: string, description: string) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', format: 'uuid' },
})

const jsonBody = (schema: SchemaObject) => ({
  required: true,
  content: {
    'application/json': { schema },
  },
})

const okResponse = (description: string, schema?: SchemaObject) => ({
  description,
  ...(schema
    ? {
        content: {
          'application/json': { schema },
        },
      }
    : {}),
})

const errorSchemaRef = { $ref: '#/components/schemas/ErrorResponse' }

const standardErrorResponses = {
  '400': {
    description: 'Validation or domain rule error',
    content: { 'application/json': { schema: errorSchemaRef } },
  },
  '401': {
    description: 'Authentication required or token invalid',
    content: { 'application/json': { schema: errorSchemaRef } },
  },
  '403': {
    description: 'Insufficient workspace or role permissions',
    content: { 'application/json': { schema: errorSchemaRef } },
  },
  '429': {
    description: 'Rate limit exceeded',
    content: { 'application/json': { schema: errorSchemaRef } },
  },
}

const secured = [{ bearerAuth: [] }]

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'TaskHub Enterprise API',
    version: '1.0.0',
    description:
      'REST API for multi-tenant collaborative workspace, project, Kanban task, time tracking, subtask, dependency DAG, and audit stream management.',
  },
  servers: [
    { url: '/', description: 'Current server' },
    { url: 'http://localhost:4000', description: 'Local development server' },
  ],
  tags: [
    { name: 'System', description: 'Health, readiness, and documentation endpoints' },
    { name: 'Auth', description: 'JWT & HttpOnly refresh-token authentication (rate limited)' },
    { name: 'Workspaces', description: 'Multi-tenant workspace management & executive overview' },
    { name: 'Members', description: 'Workspace RBAC membership operations' },
    { name: 'Projects', description: 'Project lifecycle & velocity analytics' },
    { name: 'Tasks', description: 'Task CRUD, Kanban ordering & My Tasks hub' },
    { name: 'Subtasks', description: 'Checklist items & progress tracking' },
    { name: 'Dependencies', description: 'Directed Acyclic Graph (DAG) blocker links' },
    { name: 'Worklogs', description: 'Time tracking & estimated vs logged minutes' },
    { name: 'Labels', description: 'Workspace taxonomy labels & task tagging' },
    { name: 'Comments', description: 'Markdown comments & @mentions' },
    { name: 'Attachments', description: 'Multipart task file uploads (rate limited)' },
    { name: 'Activity & Search', description: 'Audit logs, workspace search & notifications' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Access token issued by /api/v1/auth/login or /api/v1/auth/refresh',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'error' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'RATE_LIMIT_EXCEEDED' },
              message: { type: 'string', example: 'Request validation failed' },
              details: { type: 'object' },
            },
          },
        },
      },
      TaskStatus: {
        type: 'string',
        enum: ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'],
      },
      TaskPriority: {
        type: 'string',
        enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      },
      WorkspaceRole: {
        type: 'string',
        enum: ['OWNER', 'ADMIN', 'MEMBER'],
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Liveness probe',
        responses: { '200': okResponse('Service process is running') },
      },
    },
    '/ready': {
      get: {
        tags: ['System'],
        summary: 'Readiness probe (PostgreSQL connectivity)',
        responses: {
          '200': okResponse('Database connection healthy'),
          '503': okResponse('Database unreachable'),
        },
      },
    },
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account (strictly rate limited)',
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', example: 'Deepak Rathod' },
            email: { type: 'string', format: 'email', example: 'deepak@taskhub.dev' },
            password: { type: 'string', format: 'password', minLength: 8 },
          },
        }),
        responses: {
          '201': okResponse('User registered'),
          '400': standardErrorResponses['400'],
          '429': standardErrorResponses['429'],
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user and issue JWT + refresh cookie (strictly rate limited)',
        requestBody: jsonBody({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' },
          },
        }),
        responses: {
          '200': okResponse('Authenticated with access token and HttpOnly refresh cookie'),
          '401': standardErrorResponses['401'],
          '429': standardErrorResponses['429'],
        },
      },
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token cookie and issue fresh access token',
        responses: {
          '200': okResponse('Access token rotated'),
          '401': standardErrorResponses['401'],
        },
      },
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke refresh session and clear cookie',
        responses: { '200': okResponse('Logged out') },
      },
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        security: secured,
        responses: {
          '200': okResponse('Current user payload'),
          '401': standardErrorResponses['401'],
        },
      },
      patch: {
        tags: ['Auth'],
        summary: 'Update authenticated user display name',
        security: secured,
        requestBody: jsonBody({
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 100 },
          },
        }),
        responses: {
          '200': okResponse('Updated user payload'),
          '400': standardErrorResponses['400'],
          '401': standardErrorResponses['401'],
        },
      },
    },
    '/api/v1/auth/password': {
      patch: {
        tags: ['Auth'],
        summary: 'Change user password, revoke prior sessions, and rotate active refresh session',
        security: secured,
        requestBody: jsonBody({
          type: 'object',
          required: ['currentPassword', 'newPassword'],
          properties: {
            currentPassword: { type: 'string', format: 'password' },
            newPassword: { type: 'string', format: 'password', minLength: 12, maxLength: 128 },
          },
        }),
        responses: {
          '200': okResponse('Password changed and session rotated'),
          '400': standardErrorResponses['400'],
          '401': standardErrorResponses['401'],
          '429': standardErrorResponses['429'],
        },
      },
    },
    '/api/v1/auth/sessions': {
      get: {
        tags: ['Auth'],
        summary: 'Get active refresh session count for authenticated user',
        security: secured,
        responses: {
          '200': okResponse('Active session summary'),
          '401': standardErrorResponses['401'],
        },
      },
    },
    '/api/v1/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke all active refresh sessions for authenticated user across all devices',
        security: secured,
        responses: {
          '200': okResponse('All active sessions revoked'),
          '401': standardErrorResponses['401'],
        },
      },
    },
    '/api/v1/workspaces': {
      get: {
        tags: ['Workspaces'],
        summary: 'List workspaces the user belongs to',
        security: secured,
        responses: { '200': okResponse('Workspace list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Workspaces'],
        summary: 'Create a workspace (caller becomes OWNER)',
        security: secured,
        requestBody: jsonBody({
          type: 'object',
          required: ['name'],
          properties: { name: { type: 'string', example: 'Engineering Hub' } },
        }),
        responses: { '201': okResponse('Workspace created'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/overview': {
      get: {
        tags: ['Workspaces'],
        summary: 'Get cross-project KPIs, project health stats, and recent workspace activity',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Workspace overview summary'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}': {
      patch: {
        tags: ['Workspaces'],
        summary: 'Rename workspace (OWNER / ADMIN)',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['name'],
          properties: { name: { type: 'string' } },
        }),
        responses: { '200': okResponse('Workspace updated'), ...standardErrorResponses },
      },
      delete: {
        tags: ['Workspaces'],
        summary: 'Delete workspace and cascade child entities (OWNER only)',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Workspace deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/my-tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List tasks assigned to the current user across all projects in workspace',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Assigned task list'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/members': {
      get: {
        tags: ['Members'],
        summary: 'List workspace members and roles',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Member list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Members'],
        summary: 'Invite registered user by email (OWNER / ADMIN)',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['ADMIN', 'MEMBER'] },
          },
        }),
        responses: { '201': okResponse('Member added'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/members/{memberId}': {
      patch: {
        tags: ['Members'],
        summary: 'Update member role (OWNER only)',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('memberId', 'Membership UUID'),
        ],
        requestBody: jsonBody({
          type: 'object',
          required: ['role'],
          properties: { role: { type: 'string', enum: ['ADMIN', 'MEMBER'] } },
        }),
        responses: { '200': okResponse('Member role updated'), ...standardErrorResponses },
      },
      delete: {
        tags: ['Members'],
        summary: 'Remove workspace member (OWNER / ADMIN)',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('memberId', 'Membership UUID'),
        ],
        responses: { '200': okResponse('Member removed'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/projects': {
      get: {
        tags: ['Projects'],
        summary: 'List projects in workspace',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Projects list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Projects'],
        summary: 'Create project in workspace',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
          },
        }),
        responses: { '201': okResponse('Project created'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/projects/{projectId}/analytics': {
      get: {
        tags: ['Projects'],
        summary: 'Get project status, priority, workload, time-tracking, and checklist metrics',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('projectId', 'Project UUID'),
        ],
        responses: { '200': okResponse('Project analytics metrics'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/projects/{projectId}': {
      get: {
        tags: ['Projects'],
        summary: 'Get project details',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('projectId', 'Project UUID'),
        ],
        responses: { '200': okResponse('Project details'), ...standardErrorResponses },
      },
      patch: {
        tags: ['Projects'],
        summary: 'Update project metadata',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('projectId', 'Project UUID'),
        ],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
          },
        }),
        responses: { '200': okResponse('Project updated'), ...standardErrorResponses },
      },
      delete: {
        tags: ['Projects'],
        summary: 'Delete project (OWNER / ADMIN)',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('projectId', 'Project UUID'),
        ],
        responses: { '200': okResponse('Project deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/projects/{projectId}/tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List tasks for project',
        security: secured,
        parameters: [uuidParam('projectId', 'Project UUID')],
        responses: { '200': okResponse('Tasks list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Tasks'],
        summary: 'Create task in project',
        security: secured,
        parameters: [uuidParam('projectId', 'Project UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['title'],
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            status: { $ref: '#/components/schemas/TaskStatus' },
            priority: { $ref: '#/components/schemas/TaskPriority' },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
            estimatedMinutes: { type: 'integer', minimum: 0, nullable: true },
            assigneeId: { type: 'string', format: 'uuid', nullable: true },
          },
        }),
        responses: { '201': okResponse('Task created'), ...standardErrorResponses },
      },
    },
    '/api/v1/projects/{projectId}/tasks/{taskId}': {
      get: {
        tags: ['Tasks'],
        summary: 'Get task details',
        security: secured,
        parameters: [uuidParam('projectId', 'Project UUID'), uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Task detail'), ...standardErrorResponses },
      },
      patch: {
        tags: ['Tasks'],
        summary: 'Update task properties, position, or status',
        security: secured,
        parameters: [uuidParam('projectId', 'Project UUID'), uuidParam('taskId', 'Task UUID')],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            title: { type: 'string' },
            description: { type: 'string', nullable: true },
            status: { $ref: '#/components/schemas/TaskStatus' },
            priority: { $ref: '#/components/schemas/TaskPriority' },
            position: { type: 'integer', minimum: 0 },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
            estimatedMinutes: { type: 'integer', minimum: 0, nullable: true },
            assigneeId: { type: 'string', format: 'uuid', nullable: true },
          },
        }),
        responses: { '200': okResponse('Task updated'), ...standardErrorResponses },
      },
      delete: {
        tags: ['Tasks'],
        summary: 'Delete task',
        security: secured,
        parameters: [uuidParam('projectId', 'Project UUID'), uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Task deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/subtasks': {
      get: {
        tags: ['Subtasks'],
        summary: 'List task checklist subtasks',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Subtasks list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Subtasks'],
        summary: 'Create checklist subtask',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['title'],
          properties: { title: { type: 'string', maxLength: 300 } },
        }),
        responses: { '201': okResponse('Subtask created'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/subtasks/{subtaskId}': {
      patch: {
        tags: ['Subtasks'],
        summary: 'Toggle completion, rename, or reorder subtask',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID'), uuidParam('subtaskId', 'Subtask UUID')],
        requestBody: jsonBody({
          type: 'object',
          properties: {
            title: { type: 'string' },
            completed: { type: 'boolean' },
            position: { type: 'integer', minimum: 0 },
          },
        }),
        responses: { '200': okResponse('Subtask updated'), ...standardErrorResponses },
      },
      delete: {
        tags: ['Subtasks'],
        summary: 'Delete subtask',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID'), uuidParam('subtaskId', 'Subtask UUID')],
        responses: { '200': okResponse('Subtask deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/dependencies': {
      get: {
        tags: ['Dependencies'],
        summary: 'List bidirectional blocking and blockedBy task dependencies',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Dependencies lists'), ...standardErrorResponses },
      },
      post: {
        tags: ['Dependencies'],
        summary: 'Link blocking prerequisite with DFS cycle detection',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['blockingTaskId'],
          properties: { blockingTaskId: { type: 'string', format: 'uuid' } },
        }),
        responses: { '201': okResponse('Dependency created'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/dependencies/{blockingTaskId}': {
      delete: {
        tags: ['Dependencies'],
        summary: 'Remove blocking dependency link',
        security: secured,
        parameters: [
          uuidParam('taskId', 'Task UUID'),
          uuidParam('blockingTaskId', 'Blocking task UUID'),
        ],
        responses: { '200': okResponse('Dependency removed'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/worklogs': {
      get: {
        tags: ['Worklogs'],
        summary: 'List logged work entries for task',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Worklogs list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Worklogs'],
        summary: 'Log time in integer minutes against task',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['durationMinutes'],
          properties: {
            durationMinutes: { type: 'integer', minimum: 1, maximum: 10080 },
            description: { type: 'string', maxLength: 1000, nullable: true },
            loggedAt: { type: 'string', format: 'date-time' },
          },
        }),
        responses: { '201': okResponse('Worklog created'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/worklogs/{worklogId}': {
      delete: {
        tags: ['Worklogs'],
        summary: 'Delete worklog entry',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID'), uuidParam('worklogId', 'Worklog UUID')],
        responses: { '200': okResponse('Worklog deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/labels': {
      get: {
        tags: ['Labels'],
        summary: 'List workspace labels with task usage counts',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Labels list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Labels'],
        summary: 'Create label',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'color'],
          properties: {
            name: { type: 'string', maxLength: 50 },
            color: { type: 'string', example: '#6366F1' },
          },
        }),
        responses: { '201': okResponse('Label created'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/labels/{labelId}': {
      patch: {
        tags: ['Labels'],
        summary: 'Update label name or hex color',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('labelId', 'Label UUID'),
        ],
        requestBody: jsonBody({
          type: 'object',
          properties: { name: { type: 'string' }, color: { type: 'string' } },
        }),
        responses: { '200': okResponse('Label updated'), ...standardErrorResponses },
      },
      delete: {
        tags: ['Labels'],
        summary: 'Delete label',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('labelId', 'Label UUID'),
        ],
        responses: { '200': okResponse('Label deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/labels': {
      post: {
        tags: ['Labels'],
        summary: 'Attach label to task',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['labelId'],
          properties: { labelId: { type: 'string', format: 'uuid' } },
        }),
        responses: { '201': okResponse('Label attached'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/labels/{labelId}': {
      delete: {
        tags: ['Labels'],
        summary: 'Detach label from task',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID'), uuidParam('labelId', 'Label UUID')],
        responses: { '200': okResponse('Label detached'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/comments': {
      get: {
        tags: ['Comments'],
        summary: 'List task comments',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Comments list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Comments'],
        summary: 'Create markdown comment with @mention notifications',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['content'],
          properties: { content: { type: 'string' } },
        }),
        responses: { '201': okResponse('Comment added'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/comments/{commentId}': {
      delete: {
        tags: ['Comments'],
        summary: 'Delete comment (author / workspace moderators)',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID'), uuidParam('commentId', 'Comment UUID')],
        responses: { '200': okResponse('Comment deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/attachments': {
      get: {
        tags: ['Attachments'],
        summary: 'List attachments for task',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        responses: { '200': okResponse('Attachments list'), ...standardErrorResponses },
      },
      post: {
        tags: ['Attachments'],
        summary: 'Upload file attachment up to 10MB (strictly rate limited)',
        security: secured,
        parameters: [uuidParam('taskId', 'Task UUID')],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { '201': okResponse('Attachment uploaded'), ...standardErrorResponses },
      },
    },
    '/api/v1/tasks/{taskId}/attachments/{attachmentId}': {
      delete: {
        tags: ['Attachments'],
        summary: 'Delete task attachment',
        security: secured,
        parameters: [
          uuidParam('taskId', 'Task UUID'),
          uuidParam('attachmentId', 'Attachment UUID'),
        ],
        responses: { '200': okResponse('Attachment deleted'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/activity': {
      get: {
        tags: ['Activity & Search'],
        summary: 'List workspace-wide audit activity log enriched with project context',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('Workspace activity stream'), ...standardErrorResponses },
      },
    },
    '/api/v1/projects/{projectId}/activity': {
      get: {
        tags: ['Activity & Search'],
        summary: 'List project-scoped audit activity log',
        security: secured,
        parameters: [uuidParam('projectId', 'Project UUID')],
        responses: { '200': okResponse('Project activity stream'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/search': {
      get: {
        tags: ['Activity & Search'],
        summary: 'Search projects and tasks across workspace',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          { name: 'q', in: 'query', required: true, schema: { type: 'string', minLength: 1 } },
        ],
        responses: { '200': okResponse('Search results'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/notifications': {
      get: {
        tags: ['Activity & Search'],
        summary: 'List user notifications inside workspace',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: {
          '200': okResponse('Notifications and unread count'),
          ...standardErrorResponses,
        },
      },
    },
    '/api/v1/workspaces/{workspaceId}/notifications/read-all': {
      patch: {
        tags: ['Activity & Search'],
        summary: 'Mark all notifications in workspace as read',
        security: secured,
        parameters: [uuidParam('workspaceId', 'Workspace UUID')],
        responses: { '200': okResponse('All marked read'), ...standardErrorResponses },
      },
    },
    '/api/v1/workspaces/{workspaceId}/notifications/{notificationId}/read': {
      patch: {
        tags: ['Activity & Search'],
        summary: 'Mark individual notification as read',
        security: secured,
        parameters: [
          uuidParam('workspaceId', 'Workspace UUID'),
          uuidParam('notificationId', 'Notification UUID'),
        ],
        responses: { '200': okResponse('Marked read'), ...standardErrorResponses },
      },
    },
  },
} as const
