import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { normalizeError } from '../api/errors'
import { servicesQuery } from '../api/queries'
import { ActionBar } from '../components/ActionBar'
import { Picture } from '../components/Picture'
import { ErrorState, Skeleton } from '../components/states'
import { BOOKING_MONTHS_AHEAD, SHOP_NAME } from '../config'
import { images } from '../content/images'
import { shop } from '../content/shop'
import { startMotion } from '../lib/kit'
import { formatPrice } from '../lib/money'
import { todayInMadrid, weekday } from '../lib/time'

const Arrow = () => (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

function Hours() {
  const today = weekday(todayInMadrid())
  return (
    <dl className="hours">
      {shop.hours.map((row) => {
        const current = row.weekdays.includes(today) ? 'is-today' : undefined
        return (
          <div className="hours__row" key={row.label}>
            <dt className={current}>{row.label}</dt>
            <dd className={current}>{row.value}</dd>
          </div>
        )
      })}
    </dl>
  )
}

function Services() {
  const services = useQuery(servicesQuery)
  if (services.isPending) return <Skeleton rows={3} label="Cargando servicios" />
  if (services.isError) return <ErrorState error={normalizeError(services.error)} onRetry={() => void services.refetch()} />

  const active = services.data.filter((service) => service.active)
  if (active.length === 0) return <p className="notice">Todavía no hay servicios publicados.</p>

  return (
    <ul className="price-list">
      {active.map((service) => (
        <li key={service.id}>
          <Link to={`/reservar?servicio=${service.id}`}>
            <span className="price-list__name">{service.name}</span>
            <span className="price-list__price">{formatPrice(service.price)}</span>
            <span className="price-list__meta">{service.duration_minutes} minutos</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => startMotion(root.current!), [])

  return (
    <div ref={root}>
      <main id="contenido" tabIndex={-1}>
        <section className="hero hero--place" data-enter="" aria-labelledby="hero-h">
          <Picture image={images.hero} className="hero__bg" eager />
          <div className="wrap">
            <div className="hero-text">
              <div className="hero__text">
                <h1 id="hero-h">Barbería en Chamberí, Madrid</h1>
                <p className="hero__lead">Corte y barba con cita online, de lunes a viernes de 10:00 a 20:00.</p>
                <div className="btn-row">
                  <Link className="btn btn--primary" to="/reservar" data-book="">
                    Reservar cita
                    <Arrow />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="visita" data-place="visit" aria-labelledby="visit-h">
          <div className="wrap grid grid--top">
            <div className="span-6 visit-col">
              <h2 id="visit-h">Visita la barbería</h2>
              <div className="visit visit--card">
                <div className="visit__cols">
                  <div className="visit__col stack">
                    <address className="visit__address">
                      {shop.district}
                      <br />
                      {shop.city}
                    </address>
                    <a className="link" href={shop.mapUrl} target="_blank" rel="noreferrer">
                      Ver la zona
                    </a>
                    <a className="link" href={`mailto:${shop.email}`}>
                      Escríbenos
                    </a>
                  </div>
                  <div className="visit__col">
                    <Hours />
                  </div>
                </div>
                <ul className="visit__rows">
                  <li>
                    <span>Citas</span>
                    <span>Online, con tu cuenta</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="span-6">
              <Picture image={images.visit} />
            </div>
          </div>
        </section>

        <section className="section ground-surface" id="servicios" aria-labelledby="services-h">
          <div className="wrap grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="services-h">Servicios y precios</h2>
                <p>Elige uno y pasas directo a escoger día y hora.</p>
              </div>
              <Services />
            </div>
            <div className="span-6 pair">
              <Picture image={images.servicesHands} />
              <Picture image={images.servicesTowels} />
            </div>
          </div>
        </section>

        <section className="section" id="galeria" aria-labelledby="gallery-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="gallery-h">El local y el oficio</h2>
            </div>
            <div className="grid grid--top">
              <div className="span-5">
                <Picture image={images.galleryTall} />
              </div>
              <div className="span-4">
                <Picture image={images.gallerySquare} />
              </div>
              <div className="span-3">
                <Picture image={images.galleryWide} />
              </div>
            </div>
          </div>
        </section>

        <section className="section statement" data-moment="word-highlight" aria-label="Cómo funciona la cita">
          <div className="wrap">
            <p className="mo-wh__text">
              Eliges servicio, barbero y <strong>hora</strong> desde el móvil. La cita queda guardada en tu cuenta y, si te surge
              algo, la cancelas antes de que empiece.
            </p>
          </div>
        </section>
      </main>

      <footer className="footer closing footer--visit ground-inverse" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--word">
            <div className="section-head--split">
              <div>
                <h2 id="close-h">Reserva tu cita</h2>
                <p className="t-lead">Con hasta {BOOKING_MONTHS_AHEAD} meses de antelación.</p>
              </div>
              <Link className="btn btn--primary" to="/reservar" data-book="">
                Reservar cita
                <Arrow />
              </Link>
            </div>
            <p className="close__word" aria-hidden="true">
              {SHOP_NAME}
            </p>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack">
                <address className="footer__address">
                  {shop.district}, {shop.city}
                </address>
              </div>
              <div className="span-6 stack">
                <h3>Horario</h3>
                <Hours />
              </div>
            </div>
            <div className="footer__legal">
              <span>
                © {new Date().getFullYear()} {SHOP_NAME}
              </span>
              <Link to="/mis-citas">Mis citas</Link>
            </div>
          </div>
        </div>
      </footer>
      <ActionBar />
    </div>
  )
}
