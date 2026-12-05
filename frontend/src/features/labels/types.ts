export type Label = {
  id: string
  name: string
  color: string
  workspaceId: string
  createdAt: string
  _count?: {
    taskLabels: number
  }
}

export type CreateLabelInput = {
  name: string
  color: string
}

export type UpdateLabelInput = {
  name?: string
  color?: string
}
