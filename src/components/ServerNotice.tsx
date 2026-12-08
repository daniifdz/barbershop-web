import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api, unwrap } from '../api/client'

const SHOW_AFTER_MS = 1500

/** The API sleeps on Render's free plan. Ping it on load and say so if it takes a while. */
export function ServerNotice() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => unwrap(api.GET('/health', { signal })),
    retry: 6,
    retryDelay: 5000,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const [slow, setSlow] = useState(false)
  // Once the server has answered it is awake, even if the query cache is cleared at logout.
  const [awake, setAwake] = useState(false)
  if (health.isSuccess && !awake) setAwake(true)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SHOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="server-notice" role="status">
      {health.isError ? (
        <p>
          El servidor no responde.
          <button type="button" className="text-button" onClick={() => void health.refetch()}>
            Volver a intentar
          </button>
        </p>
      ) : health.isPending && slow && !awake ? (
        <p>
          <span className="server-notice__dot" aria-hidden="true" />
          Arrancando el servidor… puede tardar cerca de un minuto.
        </p>
      ) : null}
    </div>
  )
}
