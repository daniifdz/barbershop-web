import type { Appointment } from '../api/client'
import { parseInstant } from './time'

export type AppointmentState = 'upcoming' | 'started' | 'cancelled'

export function appointmentState(appointment: Appointment, now = Date.now()): AppointmentState {
  // The OpenAPI schema types status as a free string; every "cancel..." value counts as cancelled.
  if (/^cancel/i.test(appointment.status)) return 'cancelled'
  return parseInstant(appointment.starts_at).getTime() <= now ? 'started' : 'upcoming'
}
