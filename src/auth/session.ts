/** Token storage. The API issues a 30 minute JWT with no refresh and no logout. */
const KEY = 'barbershop.token'

export type EndReason = 'expired' | 'logout' | null

let endReason: EndReason = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

export const session = {
  token: (): string | null => localStorage.getItem(KEY),
  endReason: (): EndReason => endReason,
  start(token: string) {
    endReason = null
    localStorage.setItem(KEY, token)
    emit()
  },
  end(reason: Exclude<EndReason, null>) {
    endReason = reason
    localStorage.removeItem(KEY)
    emit()
  },
  reset() {
    endReason = null
    localStorage.removeItem(KEY)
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
