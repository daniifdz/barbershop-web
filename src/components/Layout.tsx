import { Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SHOP_NAME } from '../config'
import { Header } from './Header'
import { ServerNotice } from './ServerNotice'
import { Skeleton } from './states'

const TITLES: Record<string, string> = {
  '/': 'corte y barba con cita online en León',
  '/entrar': 'entrar',
  '/registro': 'crear cuenta',
  '/reservar': 'reservar cita',
  '/mis-citas': 'mis citas',
  '/cuenta': 'mi cuenta',
  '/privacidad': 'aviso de privacidad',
}

export interface HomeState {
  accountDeleted?: boolean
}

export function Layout() {
  const { pathname, hash, state } = useLocation()
  const previous = useRef(pathname)

  useEffect(() => {
    document.title = `${SHOP_NAME}: ${TITLES[pathname] ?? 'página no encontrada'}`
  }, [pathname])

  // A client side navigation behaves like a page load: top of the page, focus on the content.
  useEffect(() => {
    const changed = previous.current !== pathname
    previous.current = pathname
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else if (changed) {
      window.scrollTo(0, 0)
      document.getElementById('contenido')?.focus({ preventScroll: true })
    }
  }, [pathname, hash])

  return (
    <>
      <Header />
      <Suspense
        fallback={
          <main id="contenido" tabIndex={-1} className="page">
            <div className="wrap">
              <Skeleton label="Cargando la página" />
            </div>
          </main>
        }
      >
        <Outlet />
      </Suspense>
      <div className="server-notice flash-notice" role="status">
        {(state as HomeState | null)?.accountDeleted && <p>Tu cuenta se ha borrado.</p>}
      </div>
      <ServerNotice />
    </>
  )
}
