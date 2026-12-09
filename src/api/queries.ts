import { QueryClient, queryOptions, useQuery } from '@tanstack/react-query'
import { session } from '../auth/session'
import { api, unwrap } from './client'
import { ApiError } from './errors'

const MAX_RETRIES = 2

/**
 * The first requests may reach a sleeping server (Render's free plan wakes in about 50 s). Each attempt
 * gets 10 s and there are 6 of them, 5 s apart: 6 x 10 + 5 x 5 = 85 s at most before giving up.
 */
export const ATTEMPT_TIMEOUT_MS = 10_000
export const BOOT_RETRY_DELAY_MS = 5_000
const BOOT_RETRIES = 5

/** A signal that aborts when `signal` does, or after `ms`. */
function withTimeout(signal: AbortSignal, ms = ATTEMPT_TIMEOUT_MS) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timer = setTimeout(abort, ms)
  if (signal.aborted) abort()
  else signal.addEventListener('abort', abort, { once: true })
  return {
    signal: controller.signal,
    done() {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
    },
  }
}

async function bounded<T>(signal: AbortSignal, call: (signal: AbortSignal) => Promise<T>) {
  const attempt = withTimeout(signal)
  try {
    return await call(attempt.signal)
  } finally {
    attempt.done()
  }
}

const retryable = (error: unknown) => error instanceof ApiError && (error.status === 0 || error.status >= 500)

export function createQueryClient(overrides: { retry?: false } = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Retry only what can heal by itself: no answer, or a server error.
        retry:
          overrides.retry ??
          ((count, error) => count < MAX_RETRIES && retryable(error)),
      },
      mutations: { retry: false },
    },
  })

  // What the start-up notice is decided from: patient with a cold server, never with a 4xx.
  if (overrides.retry === undefined) {
    for (const queryKey of [servicesQuery.queryKey, barbersQuery.queryKey]) {
      client.setQueryDefaults(queryKey, {
        retry: (count, error) => count < BOOT_RETRIES && retryable(error),
        retryDelay: BOOT_RETRY_DELAY_MS,
      })
    }
  }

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
  queryFn: ({ signal }) => bounded(signal, (signal) => unwrap(api.GET('/services', { signal }))),
})

export const barbersQuery = queryOptions({
  queryKey: ['barbers'],
  queryFn: ({ signal }) => bounded(signal, (signal) => unwrap(api.GET('/barbers', { signal }))),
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
