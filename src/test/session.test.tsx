import { screen, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, unwrap } from '../api/client'
import { session } from '../auth/session'
import { renderApp } from './render'
import { server, url } from './server'

describe('query cache at the end of a session', () => {
  const appointments = () => http.get(url('/appointments/me'), () => HttpResponse.json([]))

  it('is emptied on logout', async () => {
    server.use(appointments())
    const { user, client } = renderApp('/mis-citas', { signedIn: true })
    await screen.findByText('Todavía no tienes citas.')
    client.setQueryData(['private'], 'ana')

    await user.click(screen.getByRole('button', { name: 'Salir' }))

    expect(client.getQueryData(['private'])).toBeUndefined()
    expect(client.getQueryData(['appointments'])).toBeUndefined()
    expect(client.getQueryCache().findAll({ queryKey: ['me', 'test-token'] })).toHaveLength(0)
  })

  it('is emptied when the token expires', async () => {
    server.use(appointments())
    const { client } = renderApp('/mis-citas', { signedIn: true })
    await screen.findByText('Todavía no tienes citas.')
    client.setQueryData(['private'], 'ana')

    server.use(http.get(url('/auth/me'), () => HttpResponse.json({ detail: 'invalid or missing token' }, { status: 401 })))
    await unwrap(api.GET('/auth/me')).catch(() => {})

    expect(await screen.findByText(/Tu sesión ha caducado/)).toBeInTheDocument()
    expect(client.getQueryData(['private'])).toBeUndefined()
    expect(client.getQueryData(['appointments'])).toBeUndefined()
  })

  it('does not bring back the "starting the server" notice', async () => {
    server.use(appointments())
    const { user } = renderApp('/mis-citas', { signedIn: true })
    await screen.findByText('Todavía no tienes citas.')
    // Past the delay after which pending first requests show the notice.
    await new Promise((resolve) => setTimeout(resolve, 1600))
    server.use(
      http.get(url('/services'), async () => {
        await delay(200)
        return HttpResponse.json([])
      }),
      http.get(url('/barbers'), async () => {
        await delay(200)
        return HttpResponse.json([])
      }),
    )

    await user.click(screen.getByRole('button', { name: 'Salir' }))

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Barbería en'))
    expect(screen.queryByText(/Arrancando el servidor/)).not.toBeInTheDocument()
  })
})

describe('token storage fallback', () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError')
  }
  afterEach(() => {
    vi.restoreAllMocks()
    session.reset()
  })

  it('keeps the session in memory when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)

    expect(session.token()).toBeNull()
    session.start('in-memory')
    expect(session.token()).toBe('in-memory')
    session.end('logout')
    expect(session.token()).toBeNull()
  })

  it('keeps it in memory when only writing fails (full storage)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    session.start('in-memory')
    expect(session.token()).toBe('in-memory')
  })
})
