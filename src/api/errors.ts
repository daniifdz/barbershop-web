/** An HTTP or network failure. Status 0 means the request never got an answer. */
export class ApiError extends Error {
  readonly status: number
  readonly detail: unknown
  readonly requestId: string | null
  /** The raw Retry-After header, if the response had one. */
  readonly retryAfter: string | null

  constructor(
    status: number,
    detail: unknown,
    requestId: string | null,
    options?: ErrorOptions & { retryAfter?: string | null },
  ) {
    super(`API error ${status}`, options)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.requestId = requestId
    this.retryAfter = options?.retryAfter ?? null
  }
}

export interface NormalizedError {
  message: string
  fields: Record<string, string>
  requestId?: string
}

interface ValidationItem {
  loc?: (string | number)[]
  msg?: string
  type?: string
  ctx?: { min_length?: number; max_length?: number }
}

const GENERIC = 'Algo ha fallado por nuestra parte. Inténtalo de nuevo en unos minutos.'
// Longer waits are shown as this, so an absurd header never reaches the screen.
const MAX_WAIT_SECONDS = 3600
const REJECTED = 'No hemos podido completar la petición. Revisa los datos e inténtalo de nuevo.'

// A 4xx is about the request, so none of these blames the server.
const BY_STATUS: Record<number, string> = {
  403: 'Tu cuenta no tiene permiso para hacer esto.',
  404: 'No hemos encontrado lo que buscabas.',
  409: 'Los datos han cambiado mientras tanto. Actualiza la página e inténtalo de nuevo.',
  422: 'Revisa los datos e inténtalo de nuevo.',
}

export const SAME_PASSWORD = 'La nueva contraseña debe ser distinta de la actual.'

// Known English messages from the API. Anything else gets a neutral Spanish message.
const DETAILS: [RegExp, string][] = [
  [/incorrect email or password/i, 'El correo o la contraseña no son correctos.'],
  [/invalid or missing token/i, 'Tu sesión ha caducado. Vuelve a entrar.'],
  [/(email|user).*(already|registered|exists|taken)|already.*(email|registered)/i, 'Ya existe una cuenta con ese correo.'],
  [/new password must be different/i, SAME_PASSWORD],
  [/past/i, 'Esa hora ya ha pasado. Elige otra.'],
  [/not found/i, 'No hemos encontrado lo que buscabas.'],
]

function fieldMessage(field: string, item: ValidationItem): string {
  const { type = '', ctx, msg = '' } = item
  if (type === 'missing') return 'Este campo es obligatorio.'
  if (type === 'string_too_short') {
    const min = ctx?.min_length ?? 1
    return min <= 1 ? 'Este campo es obligatorio.' : `Escribe al menos ${min} caracteres.`
  }
  if (type === 'string_too_long') return `Usa como máximo ${ctx?.max_length ?? 100} caracteres.`
  if (field === 'email' || /email/i.test(msg)) return 'Escribe un correo válido, como nombre@dominio.es.'
  if (field === 'phone') return 'Introduce un teléfono válido.'
  return 'Revisa este campo.'
}

/** Only a whole number of seconds is trusted; anything else gets the generic wait. */
function tooManyMessage(retryAfter: string | null): string {
  const seconds = /^\d+$/.test(retryAfter ?? '') ? Math.min(Number(retryAfter), MAX_WAIT_SECONDS) : 0
  let wait = 'un minuto'
  if (seconds === 1) wait = '1 segundo'
  else if (seconds > 1 && seconds <= 60) wait = `unos ${seconds} segundos`
  else if (seconds > 60) {
    const minutes = Math.ceil(seconds / 60)
    wait = minutes < 60 ? `unos ${minutes} minutos` : 'una hora'
  }
  return `Demasiados intentos, espera ${wait} e inténtalo de nuevo.`
}

function translate(detail: unknown): string | undefined {
  if (typeof detail !== 'string') return undefined
  return DETAILS.find(([pattern]) => pattern.test(detail))?.[1]
}

/**
 * Maps any thrown value (422 with array or string detail, other 4xx, 5xx, offline) to messages for the UI.
 * `rejected` says what failed, for screens with no fields to mark: it replaces the neutral 4xx messages.
 */
export function normalizeError(error: unknown, rejected?: string): NormalizedError {
  if (!(error instanceof ApiError)) return { message: GENERIC, fields: {} }
  const { status, detail, requestId } = error

  if (status === 0) {
    return { message: 'No hemos podido conectar con el servidor. Comprueba tu conexión e inténtalo otra vez.', fields: {} }
  }
  if (status >= 500) return { message: GENERIC, fields: {}, requestId: requestId ?? undefined }
  if (status === 429) return { message: tooManyMessage(error.retryAfter), fields: {} }

  if (status === 422 && Array.isArray(detail)) {
    const fields: Record<string, string> = {}
    for (const item of detail as ValidationItem[]) {
      const field = item.loc?.filter((part) => part !== 'body' && part !== 'query' && part !== 'path').at(-1)
      if (typeof field === 'string') fields[field] ??= fieldMessage(field, item)
    }
    const message = rejected ?? (Object.keys(fields).length ? 'Revisa los campos marcados.' : BY_STATUS[422])
    return { message, fields }
  }

  const known = translate(detail)
  const fields: Record<string, string> = {}
  if (known === 'Ya existe una cuenta con ese correo.') fields.email = known
  if (known === SAME_PASSWORD) fields.new_password = known
  const neutral = rejected ?? BY_STATUS[status] ?? REJECTED
  return { message: known ?? neutral, fields }
}
