import type { NormalizedError } from '../api/errors'

export function Skeleton({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div className="skeleton" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} className="skeleton__row" aria-hidden="true" />
      ))}
    </div>
  )
}

export function RequestId({ error }: { error: NormalizedError }) {
  if (!error.requestId) return null
  return (
    <p className="notice__id">
      Código de la incidencia: <code>{error.requestId}</code>
    </p>
  )
}

export function ErrorNotice({ error }: { error: NormalizedError }) {
  return (
    <div className="notice notice--error" role="alert">
      <p>{error.message}</p>
      <RequestId error={error} />
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: NormalizedError; onRetry: () => void }) {
  return (
    <div className="stack">
      <ErrorNotice error={error} />
      <button type="button" className="btn btn--secondary" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  )
}
