import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { api, unwrap, type Credentials } from '../api/client'
import { session } from './session'

export function useToken() {
  return useSyncExternalStore(session.subscribe, session.token)
}

export function useAuth() {
  const token = useToken()
  const queryClient = useQueryClient()

  const me = useQuery({
    queryKey: ['me', token],
    queryFn: ({ signal }) => unwrap(api.GET('/auth/me', { signal })),
    enabled: Boolean(token),
  })

  // Private data must not survive the session.
  useEffect(() => {
    if (!token) {
      queryClient.removeQueries({ queryKey: ['me'] })
      queryClient.removeQueries({ queryKey: ['appointments'] })
    }
  }, [token, queryClient])

  const login = useCallback(async (credentials: Credentials) => {
    const { access_token } = await unwrap(api.POST('/auth/login', { body: credentials }))
    session.start(access_token)
  }, [])

  const logout = useCallback(() => session.end('logout'), [])

  return { isAuthenticated: Boolean(token), user: token ? me.data : undefined, login, logout }
}
