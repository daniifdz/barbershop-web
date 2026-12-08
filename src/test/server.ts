import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { API_URL } from '../config'

export const url = (path: string) => `${API_URL}${path}`

export const services = [
  { id: 1, name: 'Corte', duration_minutes: 30, price: '10.00', active: true },
  { id: 2, name: 'Corte y barba', duration_minutes: 45, price: '13.00', active: true },
]
export const barbers = [{ id: 1, display_name: 'Pedro' }]
export const user = { id: 7, email: 'ana@example.com', full_name: 'Ana Prueba', phone: '600000000', role: 'client' }

export const server = setupServer(
  http.get(url('/health'), () => HttpResponse.json({ status: 'ok' })),
  http.get(url('/services'), () => HttpResponse.json(services)),
  http.get(url('/barbers'), () => HttpResponse.json(barbers)),
  http.get(url('/auth/me'), () => HttpResponse.json(user)),
)
