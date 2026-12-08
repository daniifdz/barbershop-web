import { Link } from 'react-router'

export default function NotFound() {
  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap narrow">
        <h1 className="page__title">Esta página no existe</h1>
        <p>Puede que el enlace esté mal escrito o que la hayamos movido.</p>
        <div className="btn-row">
          <Link className="btn btn--primary" to="/">
            Volver al inicio
          </Link>
          <Link className="btn btn--secondary" to="/reservar">
            Reservar cita
          </Link>
        </div>
      </div>
    </main>
  )
}
