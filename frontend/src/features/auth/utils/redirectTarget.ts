export type AuthRedirectLocation = {
  pathname?: string
  search?: string
  hash?: string
}

export type AuthLocationState = {
  from?: AuthRedirectLocation
  registrationSuccess?: boolean
  email?: string
}

/** Build the post-auth destination URL while preserving query params and hash fragments. */
export function getAuthRedirectPath(from?: AuthRedirectLocation): string {
  if (!from?.pathname) return '/dashboard'
  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
}
