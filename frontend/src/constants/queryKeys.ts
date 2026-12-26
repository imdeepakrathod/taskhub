export const queryKeys = {
  auth: {
    sessions: ['auth', 'sessions'] as const,
  },
  workspaces: {
    all: ['workspaces'] as const,
    overview: (workspaceId: string) => ['workspaces', workspaceId, 'overview'] as const,
  },
  projects: {
    all: ['projects'] as const,
    byWorkspace: (workspaceId: string) => ['projects', workspaceId] as const,
    analytics: (workspaceId: string, projectId: string) =>
      ['projects', workspaceId, projectId, 'analytics'] as const,
  },
  tasks: {
    all: ['tasks'] as const,
    byProject: (projectId: string) => ['tasks', projectId] as const,
  },
  members: {
    byWorkspace: (workspaceId: string) => ['members', workspaceId] as const,
  },
  comments: {
    byTask: (taskId: string) => ['comments', taskId] as const,
  },
  labels: {
    byWorkspace: (workspaceId: string) => ['labels', workspaceId] as const,
  },
  activity: {
    byProject: (projectId: string) => ['activity', 'project', projectId] as const,
    byWorkspace: (workspaceId: string) => ['activity', 'workspace', workspaceId] as const,
  },
  search: {
    query: (workspaceId: string, q: string) => ['search', workspaceId, q] as const,
  },
  attachments: {
    byTask: (taskId: string) => ['attachments', taskId] as const,
  },
  subtasks: {
    byTask: (taskId: string) => ['subtasks', taskId] as const,
  },
  dependencies: {
    byTask: (taskId: string) => ['dependencies', taskId] as const,
  },
  notifications: {
    byWorkspace: (workspaceId: string) => ['notifications', workspaceId] as const,
  },
  myTasks: {
    byWorkspace: (workspaceId: string) => ['my-tasks', workspaceId] as const,
  },
} as const
