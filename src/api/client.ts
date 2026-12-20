import createClient, { type Middleware } from 'openapi-fetch'
import { API_URL } from '../config'
import { session } from '../auth/session'
import { ApiError } from './errors'
import type { components, paths } from './schema'

type Schemas = components['schemas']
export type Service = Schemas['ServiceRead']
export type Barber = Schemas['BarberRead']
export type Appointment = Schemas['AppointmentRead']
export type Availability = Schemas['AvailabilityRead']
export type User = Schemas['UserRead']
export type NewAppointment = Schemas['AppointmentCreate']
export type Credentials = Schemas['LoginRequest']
export type NewUser = Schemas['UserCreate']

// Signing in and signing up never use the current session: a stale token must not travel with them,
// and their 401 is about the credentials, not about the session.
const PUBLIC: string[] = ['/auth/login', '/auth/register'] satisfies (keyof paths)[]

const auth: Middleware = {
  onRequest({ request, schemaPath }) {
    if (PUBLIC.includes(schemaPath)) return request
    const token = session.token()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  },
  onResponse({ request, response }) {
    // Only a request that carried the current token can mean "your session ended".
    const sent = request.headers.get('Authorization')
    if (response.status === 401 && sent && sent === `Bearer ${session.token()}`) session.end('expired')
    return response
  },
}

export const api = createClient<paths>({
  baseUrl: API_URL,
  // Resolved on each call so tests can intercept it.
  fetch: (request) => globalThis.fetch(request),
})
api.use(auth)

/** Turns an openapi-fetch result into data, or throws an ApiError. */
export async function unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  let result
  try {
    result = await call
  } catch (cause) {
    throw new ApiError(0, undefined, null, { cause })
  }
  const { data, error, response } = result
  // 204 No Content is a success without a body.
  if (!response.ok || (data === undefined && response.status !== 204)) {
    const detail = (error as { detail?: unknown } | undefined)?.detail
    throw new ApiError(response.status, detail, response.headers.get('X-Request-ID'), {
      retryAfter: response.headers.get('Retry-After'),
    })
  }
  return data as T
}
