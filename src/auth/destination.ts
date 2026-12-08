import type { LoginState } from './RequireAuth'

/** Where to go after signing in. Only paths inside this app. */
export function destination(state: unknown): string {
  const from = (state as LoginState | null)?.from
  return from && from.startsWith('/') && !from.startsWith('//') ? from : '/reservar'
}
