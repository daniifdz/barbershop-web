import { act, screen } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from './render'
import { server, url } from './server'

const STARTING = /Arrancando el servidor/
const DOWN = /El servidor no responde/

/** Both first requests: the notice only speaks of a dead server when none of them got through. */
const bothRequests = (resolver: () => Response | Promise<Response>) => [
  http.get(url('/services'), resolver),
  http.get(url('/barbers'), resolver),
]

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] }))
afterEach(() => vi.useRealTimers())

describe('start-up notice', () => {
  it('ignores a blocked /health ping when the real requests succeed', async () => {
    server.use(
      http.get(url('/health'), () => {
        return HttpResponse.error()
      }),
    )
    renderApp('/', { patient: true })
    await advance(100_000)

    expect(screen.queryByText(STARTING)).not.toBeInTheDocument()
    expect(screen.queryByText(DOWN)).not.toBeInTheDocument()
  })

  it('says the server is starting while the first requests are slow, then hides it', async () => {
    server.use(
      ...bothRequests(async () => {
        await delay(5000)
        return HttpResponse.json([])
      }),
    )
    renderApp('/', { patient: true })
    await advance(2000)
    expect(screen.getByText(STARTING)).toBeInTheDocument()

    await advance(5000)
    expect(screen.queryByText(STARTING)).not.toBeInTheDocument()
    expect(screen.queryByText(DOWN)).not.toBeInTheDocument()
  })

  it('says the server does not respond only after the real requests fail all their retries', async () => {
    let attempts = 0
    server.use(
      ...bothRequests(() => {
        attempts++
        return HttpResponse.error()
      }),
    )
    renderApp('/', { patient: true })

    // Instant failures: retries 5 s apart, the last one at 25 s.
    await advance(20_000)
    expect(screen.queryByText(DOWN)).not.toBeInTheDocument()
    expect(screen.getByText(STARTING)).toBeInTheDocument()

    await advance(10_000)
    const notice = screen.getByText(DOWN)
    expect(notice).toHaveTextContent('Si usas un bloqueador de anuncios, prueba a desactivarlo para este sitio.')
    expect(screen.getByRole('button', { name: 'Volver a intentar' })).toBeInTheDocument()
    expect(attempts).toBe(12) // 6 attempts each for services and barbers
  })

  it('gives up on an attempt that hangs after 10 s', async () => {
    let attempts = 0
    server.use(
      ...bothRequests(async () => {
        attempts++
        await delay('infinite')
        return HttpResponse.json([])
      }),
    )
    renderApp('/', { patient: true })

    await advance(10_100)
    expect(attempts).toBe(2)
    await advance(5000)
    expect(attempts).toBe(4)

    // 6 attempts x 10 s + 5 pauses x 5 s = 85 s.
    await advance(64_000)
    expect(screen.queryByText(DOWN)).not.toBeInTheDocument()
    await advance(6000)
    expect(screen.getByText(DOWN)).toBeInTheDocument()
  })
})
