import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { barbersQuery, servicesQuery } from '../api/queries'

const SHOW_AFTER_MS = 1500

/**
 * The API sleeps on Render's free plan. The notice follows the app's own first requests (services and
 * barbers), never a separate ping: an ad blocker can block a ping while the API is fine.
 * "Not responding" is only said once those requests have failed after all their retries.
 */
export function ServerNotice() {
  const services = useQuery(servicesQuery)
  const barbers = useQuery(barbersQuery)
  const requests = [services, barbers]
  const [slow, setSlow] = useState(false)
  // Once the server has answered it is awake, even if the query cache is cleared at logout.
  const [awake, setAwake] = useState(false)
  if (requests.some((request) => request.isSuccess) && !awake) setAwake(true)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SHOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  const failed = !awake && requests.some((request) => request.isError)
  const waiting = !awake && requests.some((request) => request.isPending)

  return (
    <div className="server-notice" role="status">
      {failed ? (
        <p>
          El servidor no responde. Si usas un bloqueador de anuncios, prueba a desactivarlo para este sitio.
          <button
            type="button"
            className="text-button"
            onClick={() => requests.filter((request) => request.isError).forEach((request) => void request.refetch())}
          >
            Volver a intentar
          </button>
        </p>
      ) : waiting && slow ? (
        <p>
          <span className="server-notice__dot" aria-hidden="true" />
          Arrancando el servidor… puede tardar cerca de un minuto.
        </p>
      ) : null}
    </div>
  )
}
