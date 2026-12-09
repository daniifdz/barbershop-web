import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api, unwrap, type Appointment } from '../api/client'
import { ApiError, normalizeError, type NormalizedError } from '../api/errors'
import { appointmentsKey, availabilityKey, barbersQuery, servicesQuery, useMyAppointments } from '../api/queries'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ErrorNotice, ErrorState, Skeleton } from '../components/states'
import { appointmentState, type AppointmentState } from '../lib/appointments'
import { formatPrice } from '../lib/money'
import { formatHour, formatInstantDay, parseInstant } from '../lib/time'

const LABELS: Record<AppointmentState, string> = { upcoming: 'Confirmada', started: 'Pasada', cancelled: 'Cancelada' }
const EXPLANATIONS: Record<AppointmentState, string | null> = {
  upcoming: null,
  started: 'Ya ha empezado, no se puede cancelar.',
  cancelled: 'Ya está cancelada.',
}
const CONFLICT = 'No se puede cancelar: la cita ya estaba cancelada o ya ha empezado.'
const GONE = 'No encontramos esa cita en tu cuenta. Hemos actualizado la lista.'
const REJECTED = 'No hemos podido cancelar la cita. Actualiza la página e inténtalo de nuevo.'

function cancelError(error: unknown): NormalizedError {
  if (error instanceof ApiError && error.status === 409) return { message: CONFLICT, fields: {} }
  if (error instanceof ApiError && error.status === 404) return { message: GONE, fields: {} }
  return normalizeError(error, REJECTED)
}

type Feedback = { ok: true } | { ok: false; error: NormalizedError }

/** Re-renders now and then, so a cita that starts while the page is open stops being cancellable. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export default function Appointments() {
  const appointments = useMyAppointments()
  const services = useQuery(servicesQuery)
  const barbers = useQuery(barbersQuery)
  const queryClient = useQueryClient()
  const now = useNow()
  const [target, setTarget] = useState<Appointment>()
  const [feedback, setFeedback] = useState<Feedback>()
  const feedbackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (feedback) feedbackRef.current?.focus()
  }, [feedback])

  const cancel = useMutation({
    mutationFn: (id: number) =>
      unwrap(api.POST('/appointments/{appointment_id}/cancel', { params: { path: { appointment_id: id } } })),
    onSuccess: () => setFeedback({ ok: true }),
    onError: (error) => setFeedback({ ok: false, error: cancelError(error) }),
    onSettled: () => {
      setTarget(undefined)
      void queryClient.invalidateQueries({ queryKey: appointmentsKey })
      void queryClient.invalidateQueries({ queryKey: availabilityKey })
    },
  })

  // /appointments/me has only ids: join them here. An id may no longer be in the public lists.
  const serviceOf = (item: Appointment) => services.data?.find((service) => service.id === item.service_id)
  const barberName = (item: Appointment) => barbers.data?.find((barber) => barber.id === item.barber_id)?.display_name
  const describe = (item: Appointment) => `${formatInstantDay(item.starts_at)}, a las ${formatHour(item.starts_at)}`

  const sorted = [...(appointments.data ?? [])].sort(
    (a, b) => parseInstant(a.starts_at).getTime() - parseInstant(b.starts_at).getTime(),
  )
  const upcoming = sorted.filter((item) => appointmentState(item, now) === 'upcoming')
  const rest = sorted.filter((item) => appointmentState(item, now) !== 'upcoming').reverse()

  const row = (item: Appointment) => {
    const state = appointmentState(item, now)
    const service = serviceOf(item)
    const reason = EXPLANATIONS[state]
    const reasonId = `reason-${item.id}`
    return (
      <li key={item.id} className={`appointment appointment--${state}`}>
        <div>
          <h3 className="appointment__when">{describe(item)}</h3>
          <p>
            {service?.name ?? 'Servicio'} con {barberName(item) ?? 'tu barbero'}
            {service && `, ${formatPrice(service.price)}`}
          </p>
          <p className="appointment__state">{LABELS[state]}</p>
        </div>
        <div className="appointment__actions">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={state !== 'upcoming'}
            aria-describedby={reason ? reasonId : undefined}
            aria-label={`Cancelar cita del ${describe(item)}`}
            onClick={() => {
              setFeedback(undefined)
              setTarget(item)
            }}
          >
            Cancelar cita
          </button>
          {reason && (
            <p className="t-small muted" id={reasonId}>
              {reason}
            </p>
          )}
        </div>
      </li>
    )
  }

  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap medium">
        <h1 className="page__title">Mis citas</h1>

        <div ref={feedbackRef} tabIndex={-1} className="feedback">
          {feedback &&
            (feedback.ok ? (
              <p className="notice" role="status">
                Cita cancelada.
              </p>
            ) : (
              <ErrorNotice error={feedback.error} />
            ))}
        </div>

        {appointments.isPending ? (
          <Skeleton rows={3} label="Cargando tus citas" />
        ) : appointments.isError ? (
          <ErrorState error={normalizeError(appointments.error)} onRetry={() => void appointments.refetch()} />
        ) : sorted.length === 0 ? (
          <div className="stack">
            <p>Todavía no tienes citas.</p>
            <Link className="btn btn--primary" to="/reservar">
              Reservar cita
            </Link>
          </div>
        ) : (
          <>
            <section aria-labelledby="upcoming-h">
              <h2 className="group-title" id="upcoming-h">
                Próximas
              </h2>
              {upcoming.length ? (
                <ul className="appointments">{upcoming.map(row)}</ul>
              ) : (
                <p className="muted">No tienes citas pendientes.</p>
              )}
            </section>
            {rest.length > 0 && (
              <section aria-labelledby="rest-h">
                <h2 className="group-title" id="rest-h">
                  Anteriores y canceladas
                </h2>
                <ul className="appointments">{rest.map(row)}</ul>
              </section>
            )}
          </>
        )}

        {target && (
          <ConfirmDialog
            title="¿Cancelar esta cita?"
            confirmLabel={cancel.isPending ? 'Cancelando…' : 'Cancelar la cita'}
            cancelLabel="Mantener la cita"
            busy={cancel.isPending}
            onClose={() => setTarget(undefined)}
            onConfirm={() => cancel.mutate(target.id)}
          >
            <p>
              {serviceOf(target)?.name ?? 'Tu cita'}, {describe(target)}. La hora quedará libre para otra persona.
            </p>
          </ConfirmDialog>
        )}
      </div>
    </main>
  )
}
