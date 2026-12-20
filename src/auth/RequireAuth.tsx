import { Navigate, Outlet, useLocation } from 'react-router'
import type { HomeState } from '../components/Layout'
import { session } from './session'
import { useAuth } from './useAuth'

export interface LoginState {
  from?: string
  expired?: boolean
}

export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    const reason = session.endReason()
    if (reason === 'logout') return <Navigate to="/" replace />
    if (reason === 'deleted') return <Navigate to="/" replace state={{ accountDeleted: true } satisfies HomeState} />
    const state: LoginState = { from: location.pathname + location.search, expired: reason === 'expired' }
    return <Navigate to="/entrar" replace state={state} />
  }
  return <Outlet />
}
