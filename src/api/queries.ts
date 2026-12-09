import { QueryClient, queryOptions, useQuery } from '@tanstack/react-query'
import { session } from '../auth/session'
import { api, unwrap } from './client'
import { ApiError } from './errors'

const MAX_RETRIES = 2

export function createQueryClient(overrides: { retry?: false } = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Retry only what can heal by itself: no answer, or a server error.
        retry:
          overrides.retry ??
          ((count, error) => count < MAX_RETRIES && error instanceof ApiError && (error.status === 0 || error.status >= 500)),
      },
      mutations: { retry: false },
    },
  })

  // Nothing fetched for one session may survive it: expiry, logout, or another account in another tab.
  let token = session.token()
  session.subscribe(() => {
    const next = session.token()
    if (token && next !== token) client.clear()
    token = next
  })

  return client
}

export const servicesQuery = queryOptions({
  queryKey: ['services'],
  queryFn: ({ signal }) => unwrap(api.GET('/services', { signal })),
})

export const barbersQuery = queryOptions({
  queryKey: ['barbers'],
  queryFn: ({ signal }) => unwrap(api.GET('/barbers', { signal })),
})

export const availabilityKey = ['availability'] as const

export function useAvailability(barberId?: number, serviceId?: number, date?: string) {
  return useQuery({
    queryKey: [...availabilityKey, barberId, serviceId, date],
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/barbers/{barber_id}/availability', {
          params: { path: { barber_id: barberId! }, query: { service_id: serviceId!, date: date! } },
          signal,
        }),
      ),
    enabled: Boolean(barberId && serviceId && date),
    // Slots are taken by other people all the time.
    staleTime: 0,
  })
}

export const appointmentsKey = ['appointments'] as const

export function useMyAppointments() {
  return useQuery({
    queryKey: appointmentsKey,
    queryFn: ({ signal }) => unwrap(api.GET('/appointments/me', { signal })),
    staleTime: 0,
  })
}
