import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { SHOP_NAME } from '../config'

const SECTIONS = [
  ['visita', 'Visita'],
  ['servicios', 'Servicios'],
  ['galeria', 'Galería'],
]

export function Header() {
  const { isAuthenticated, logout } = useAuth()
  const { pathname, hash } = useLocation()
  const [openAt, setOpenAt] = useState<string | null>(null)
  // The menu belongs to the place where it was opened: any navigation closes it.
  const here = pathname + hash
  const open = openAt === here
  const close = () => setOpenAt(null)

  useEffect(() => {
    if (!open) return
    document.body.classList.add('nav-locked')
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenAt(null)
      document.querySelector<HTMLButtonElement>('.nav__toggle')?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('nav-locked')
    }
  }, [open])

  return (
    <header className={`nav nav--split${open ? ' is-open' : ''}`}>
      <div className="wrap nav__bar">
        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>
        <Link className="nav__logo" to="/" onClick={close}>
          <span className="mark" data-mark="dots" aria-hidden="true" />
          {SHOP_NAME}
        </Link>
        <nav className="nav__links" aria-label="Principal">
          {SECTIONS.map(([id, label]) => (
            <div className="nav__item" key={id}>
              <Link className="nav__link" to={`/#${id}`} onClick={close}>
                {label}
              </Link>
            </div>
          ))}
        </nav>
        <div className="nav__actions">
          {isAuthenticated ? (
            <>
              <NavLink className="nav__link" to="/mis-citas" onClick={close}>
                Mis citas
              </NavLink>
              <NavLink className="nav__link" to="/cuenta" onClick={close}>
                Mi cuenta
              </NavLink>
              <button type="button" className="nav__link nav__logout" onClick={logout}>
                Salir
              </button>
            </>
          ) : (
            <NavLink className="nav__link" to="/entrar" onClick={close}>
              Entrar
            </NavLink>
          )}
          <Link className="btn btn--primary" to="/reservar" onClick={close}>
            Reservar cita
          </Link>
        </div>
        <button
          className="nav__toggle"
          type="button"
          aria-expanded={open}
          aria-label="Menú"
          onClick={() => setOpenAt(open ? null : here)}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d={open ? 'M4 4l10 10M14 4L4 14' : 'M2 5h14M2 13h14'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </header>
  )
}
