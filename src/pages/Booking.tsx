import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, unwrap, type NewAppointment } from '../api/client'
import { ApiError, normalizeError, type NormalizedError } from '../api/errors'
import { appointmentsKey, availabilityKey, barbersQuery, servicesQuery, useAvailability } from '../api/queries'
import { Calendar } from '../components/Calendar'
import { ErrorNotice, ErrorState, Skeleton } from '../components/states'
import { BOOKING_MONTHS_AHEAD } from '../config'
import { formatPrice } from '../lib/money'
import { addMonths, formatDay, formatHour, formatInstantDay, isDay, todayInMadrid } from '../lib/time'

const TAKEN: NormalizedError = {
  message: 'Ese hueco se acaba de ocupar. Hemos actualizado la lista: elige otra hora.',
  fields: {},
}
const GONE = 'Ese servicio o barbero ya no está disponible. Vuelve a elegirlos.'
const REJECTED = 'No hemos podido reservar esa cita. Elige otra hora u otro día.'

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="step" aria-labelledby={`step-${number}`}>
      <h2 className="step__title" id={`step-${number}`}>
        <span className="step__number" aria-hidden="true">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function Booking() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const services = useQuery(servicesQuery)
  const barbers = useQuery(barbersQuery)
  const slotList = useRef<HTMLDivElement>(null)
  const done = useRef<HTMLHeadingElement>(null)
  const [failure, setFailure] = useState<NormalizedError>()

  const today = todayInMadrid()
  const lastDay = addMonths(today, BOOKING_MONTHS_AHEAD)

  // The choice lives in the URL, so it survives a reload and a trip through the login page.
  const activeServices = services.data?.filter((item) => item.active)
  const service = activeServices?.find((item) => item.id === Number(params.get('servicio')))
  const barber =
    barbers.data?.find((item) => item.id === Number(params.get('barbero'))) ??
    (barbers.data?.length === 1 ? barbers.data[0] : undefined)
  const dayParam = params.get('dia')
  const day = isDay(dayParam) && dayParam >= today && dayParam <= lastDay ? dayParam : undefined

  const availability = useAvailability(barber?.id, service?.id, day)
  const slots = availability.data?.slots
  const slotParam = params.get('hueco')
  // Only a time the API is offering right now can be selected.
  const slot = slotParam && slots?.includes(slotParam) ? slotParam : undefined

  const updateUrl = (changes: Record<string, string | null>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )

  const choose = (changes: Record<string, string | null>) => {
    setFailure(undefined)
    updateUrl(changes)
  }

  const dropTakenTime = () => {
    updateUrl({ hueco: null })
    slotList.current?.focus()
  }

  const booking = useMutation({
    // starts_at goes back exactly as the API sent it.
    mutationFn: (body: NewAppointment) => unwrap(api.POST('/appointments', { body })),
    onSuccess: () => {
      // The booked time leaves the list on the next refresh: it must not count as taken by someone else.
      choose({ hueco: null })
      void queryClient.invalidateQueries({ queryKey: appointmentsKey })
      void queryClient.invalidateQueries({ queryKey: availabilityKey })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        // Keep service, barber and day; drop only the time, refresh the list and go to it.
        setFailure(TAKEN)
        dropTakenTime()
        void queryClient.invalidateQueries({ queryKey: availabilityKey })
      } else if (error instanceof ApiError && error.status === 404) {
        setFailure({ message: GONE, fields: {} })
        void queryClient.invalidateQueries({ queryKey: servicesQuery.queryKey })
        void queryClient.invalidateQueries({ queryKey: barbersQuery.queryKey })
      } else {
        setFailure(normalizeError(error, REJECTED))
      }
    },
  })

  // The chosen time can also disappear on its own: a refresh on coming back to the tab, or an old link.
  const vanished =
    slotParam && availability.isSuccess && !availability.isFetching && !slot && !booking.isPending && !booking.isSuccess ? slotParam : undefined
  if (vanished && failure !== TAKEN) setFailure(TAKEN)
  const onVanished = useEffectEvent(dropTakenTime)
  useEffect(() => {
    if (vanished) onVanished()
  }, [vanished])

  useEffect(() => {
    if (booking.isSuccess) done.current?.focus()
  }, [booking.isSuccess])

  if (booking.isSuccess && service && barber) {
    const { starts_at } = booking.data
    return (
      <main id="contenido" tabIndex={-1} className="page">
        <div className="wrap narrow">
          <h1 className="page__title" ref={done} tabIndex={-1}>
            Cita reservada
          </h1>
          <p className="confirm__when">
            {formatInstantDay(starts_at)}, a las {formatHour(starts_at)}
          </p>
          <p>
            {service.name} con {barber.display_name}, {formatPrice(service.price)}.
          </p>
          <div className="btn-row">
            <Link className="btn btn--primary" to="/mis-citas">
              Ver mis citas
            </Link>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                booking.reset()
                choose({ servicio: null, dia: null, hueco: null })
              }}
            >
              Reservar otra cita
            </button>
          </div>
        </div>
      </main>
    )
  }

  const loadError = services.error ?? barbers.error
  // Present only when everything needed to book is chosen.
  const order = service && barber && slot ? { service_id: service.id, barber_id: barber.id, starts_at: slot } : undefined

  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap">
        <h1 className="page__title">Reserva tu cita</h1>
        {loadError ? (
          <ErrorState
            error={normalizeError(loadError)}
            onRetry={() => {
              void services.refetch()
              void barbers.refetch()
            }}
          />
        ) : (
          <div className="booking">
            <div className="booking__steps">
              <Step number={1} title="Elige servicio">
                {!activeServices ? (
                  <Skeleton rows={2} label="Cargando servicios" />
                ) : activeServices.length === 0 ? (
                  <p className="notice">Ahora mismo no hay servicios que reservar.</p>
                ) : (
                  <fieldset className="options">
                    <legend className="sr-only">Servicio</legend>
                    {activeServices.map((item) => (
                      <label className="option" key={item.id}>
                        <input
                          type="radio"
                          name="service"
                          checked={item.id === service?.id}
                          onChange={() => choose({ servicio: String(item.id), hueco: null })}
                        />
                        <span className="option__name">{item.name}</span>
                        <span className="option__price">{formatPrice(item.price)}</span>
                        <span className="option__meta">{item.duration_minutes} minutos</span>
                      </label>
                    ))}
                  </fieldset>
                )}
              </Step>

              <Step number={2} title="Elige barbero">
                {!barbers.data ? (
                  <Skeleton rows={1} label="Cargando barberos" />
                ) : barbers.data.length === 0 ? (
                  <p className="notice">Ahora mismo no hay barberos disponibles.</p>
                ) : (
                  <fieldset className="options">
                    <legend className="sr-only">Barbero</legend>
                    {barbers.data.map((item) => (
                      <label className="option" key={item.id}>
                        <input
                          type="radio"
                          name="barber"
                          checked={item.id === barber?.id}
                          onChange={() => choose({ barbero: String(item.id), hueco: null })}
                        />
                        <span className="option__name">{item.display_name}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
              </Step>

              <div className="booking__when">
                <Step number={3} title="Elige día">
                  <Calendar min={today} max={lastDay} selected={day} onSelect={(next) => choose({ dia: next, hueco: null })} />
                </Step>

                <Step number={4} title="Elige hora">
                  <div className="slots" ref={slotList} tabIndex={-1} role="group" aria-label="Huecos disponibles">
                    {failure && !slot && <ErrorNotice error={failure} />}
                    {!service || !barber || !day ? (
                      <p className="muted">Elige servicio, barbero y día para ver las horas.</p>
                    ) : availability.isPending ? (
                      <Skeleton rows={4} label="Buscando huecos" />
                    ) : availability.isError ? (
                      <ErrorState error={normalizeError(availability.error)} onRetry={() => void availability.refetch()} />
                    ) : availability.data.slots.length === 0 ? (
                      <p className="notice" role="status">
                        No hay huecos este día, prueba otro.
                      </p>
                    ) : (
                      <>
                        <p className="slots__day" role="status">
                          {formatDay(day)}
                          <span className="sr-only">: {availability.data.slots.length} huecos</span>
                        </p>
                        <ul className="slots__list" aria-busy={availability.isFetching}>
                          {availability.data.slots.map((item) => (
                            <li key={item}>
                              <button type="button" className="slot" aria-pressed={item === slot} onClick={() => choose({ hueco: item })}>
                                {formatHour(item)}
                              </button>
                            </li>
                          ))}
                        </ul>
                        <p className="t-small muted">Hora de Madrid.</p>
                      </>
                    )}
                  </div>
                </Step>
              </div>
            </div>

            <aside className="summary ground-inverse" aria-labelledby="summary-h">
              <h2 id="summary-h" className="summary__title">
                Tu cita
              </h2>
              <dl className="summary__list">
                <dt>Servicio</dt>
                <dd>{service ? `${service.name}, ${service.duration_minutes} min` : 'Sin elegir'}</dd>
                <dt>Barbero</dt>
                <dd>{barber?.display_name ?? 'Sin elegir'}</dd>
                <dt>Día</dt>
                <dd>{day ? formatDay(day) : 'Sin elegir'}</dd>
                <dt>Hora</dt>
                <dd>{slot ? formatHour(slot) : 'Sin elegir'}</dd>
                <dt>Precio</dt>
                <dd>{service ? formatPrice(service.price) : 'Sin elegir'}</dd>
              </dl>
              {failure && slot && <ErrorNotice error={failure} />}
              <button
                type="button"
                className="btn btn--primary btn--block"
                disabled={!order || booking.isPending}
                onClick={() => {
                  if (order) booking.mutate(order)
                }}
              >
                {booking.isPending ? 'Reservando…' : 'Confirmar reserva'}
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
