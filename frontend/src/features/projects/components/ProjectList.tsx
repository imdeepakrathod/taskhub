import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { formatDisplayDate } from '../../../lib/date'
import { useWorkspaceOverview } from '../../workspaces/hooks/useWorkspaceOverview'
import { useCreateProject } from '../hooks/useCreateProject'
import { useProjects } from '../hooks/useProjects'
import { createProjectSchema, type CreateProjectFormData } from '../schemas/projectSchemas'
import type { Project } from '../types'
import { ProjectCompletionBar, ProjectHealthBadges } from './ProjectHealthMetrics'

type ProjectListProps = {
  workspaceId: string
  workspaceName: string
  onSelectProject?: (project: Project) => void
}

export function ProjectList({ workspaceId, workspaceName, onSelectProject }: ProjectListProps) {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const { data: projects = [], isLoading, error } = useProjects(workspaceId)
  const { data: overview } = useWorkspaceOverview(workspaceId)
  const { mutateAsync: createProjectMutation, isPending } = useCreateProject(workspaceId)

  const healthByProjectId = new Map((overview?.projectsHealth ?? []).map((item) => [item.id, item]))

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateProjectFormData>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: '', description: '' },
  })

  const onSubmit = async (data: CreateProjectFormData) => {
    try {
      await createProjectMutation(data)
      reset()
      setShowCreateModal(false)
    } catch {
      // Handled by query client
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            {workspaceName} Projects
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            Select a project to open its Kanban board
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </button>
      </div>

      {isLoading && <p className="text-sm text-gray-600 dark:text-gray-300">Loading projects...</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">Failed to load projects.</p>}

      {!isLoading && projects.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-800 p-12 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            No projects yet. Create your first project to get started!
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => {
          const health = healthByProjectId.get(project.id)
          const openTasks = health?.openTasks ?? 0
          const totalTasks = health?.totalTasks ?? 0
          const overdueTasks = health?.overdueTasks ?? 0
          const blockedTasks = health?.blockedTasks ?? 0
          const completionPercentage = health?.completionPercentage ?? 0

          return (
            <div
              key={project.id}
              onClick={() => onSelectProject?.(project)}
              className="flex flex-col justify-between rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-2xs hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md cursor-pointer transition gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {project.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 font-semibold shrink-0">
                    <span>Open board</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                {project.description && (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                    {project.description}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                {overview && (
                  <div className="space-y-2.5">
                    <ProjectHealthBadges
                      openTasks={openTasks}
                      totalTasks={totalTasks}
                      overdueTasks={overdueTasks}
                      blockedTasks={blockedTasks}
                    />
                    <ProjectCompletionBar
                      completionPercentage={completionPercentage}
                      totalTasks={totalTasks}
                    />
                  </div>
                )}

                <div className="border-t border-gray-100 dark:border-gray-800 pt-3 text-xs text-gray-600 dark:text-gray-300">
                  Created {formatDisplayDate(project.createdAt)}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-gray-900 p-6 shadow-2xl border border-gray-100 dark:border-gray-800">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Create New Project
            </h3>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Project Name *
                </label>
                <input
                  {...register('name')}
                  placeholder="e.g. Website Redesign"
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Description
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  placeholder="Optional brief description"
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
                >
                  {isPending ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
