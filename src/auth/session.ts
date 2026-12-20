/** Token storage. The API issues a 30 minute JWT with no refresh and no logout. */
const KEY = 'barbershop.token'

export type EndReason = 'expired' | 'logout' | 'deleted' | null

let endReason: EndReason = null
// Storage can be blocked or full (privacy modes, quota). The session then lives in memory.
let memory: string | null = null
let storageFailed = false

function read(): string | null {
  if (storageFailed) return memory
  try {
    return localStorage.getItem(KEY)
  } catch {
    return memory
  }
}

function write(token: string | null) {
  memory = token
  try {
    if (token === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, token)
    storageFailed = false
  } catch {
    storageFailed = true
  }
}
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

export const session = {
  token: read,
  endReason: (): EndReason => endReason,
  start(token: string) {
    endReason = null
    write(token)
    emit()
  },
  end(reason: Exclude<EndReason, null>) {
    endReason = reason
    write(null)
    emit()
  },
  reset() {
    endReason = null
    write(null)
    emit()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    window.addEventListener('storage', listener)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', listener)
    }
  },
}
