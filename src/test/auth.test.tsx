import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { api, unwrap } from '../api/client'
import { normalizeError } from '../api/errors'
import { session } from '../auth/session'
import { renderApp } from './render'
import { server, url } from './server'

const location = () => screen.getByTestId('location')

async function fillLogin(user: ReturnType<typeof renderApp>['user'], password: string) {
  await user.type(await screen.findByLabelText('Correo'), 'ana@example.com')
  await user.type(screen.getByLabelText('Contraseña'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('login', () => {
  it('stores the token and goes to the booking page', async () => {
    let body: unknown
    server.use(
      http.post(url('/auth/login'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ access_token: 'jwt-123', token_type: 'bearer' })
      }),
    )
    const { user } = renderApp('/entrar')
    await fillLogin(user, 'secreta123')

    expect(await screen.findByRole('heading', { name: 'Reserva tu cita' })).toBeInTheDocument()
    expect(session.token()).toBe('jwt-123')
    expect(body).toEqual({ email: 'ana@example.com', password: 'secreta123' })
  })

  it('shows a clear message on a wrong password and stays on the form', async () => {
    server.use(http.post(url('/auth/login'), () => HttpResponse.json({ detail: 'incorrect email or password' }, { status: 401 })))
    const { user } = renderApp('/entrar')
    await fillLogin(user, 'incorrecta')

    expect(await screen.findByRole('alert')).toHaveTextContent('El correo o la contraseña no son correctos.')
    expect(location()).toHaveTextContent('/entrar')
    expect(session.token()).toBeNull()
  })

  it('shows the request id of a server error', async () => {
    server.use(
      http.post(url('/auth/login'), () =>
        HttpResponse.json({ detail: 'boom' }, { status: 500, headers: { 'X-Request-ID': 'req-42' } }),
      ),
    )
    const { user } = renderApp('/entrar')
    await fillLogin(user, 'secreta123')

    expect(await screen.findByRole('alert')).toHaveTextContent('req-42')
  })
})

describe('public auth endpoints', () => {
  // Asked of the client directly: with a token stored, the app does not show the login form.
  it('send no token, and a wrong password does not end the stored session as expired', async () => {
    const sent: (string | null)[] = []
    server.use(
      http.post(url('/auth/login'), ({ request }) => {
        sent.push(request.headers.get('Authorization'))
        return HttpResponse.json({ detail: 'incorrect email or password' }, { status: 401 })
      }),
      http.post(url('/auth/register'), ({ request }) => {
        sent.push(request.headers.get('Authorization'))
        return HttpResponse.json({ detail: 'invalid or missing token' }, { status: 401 })
      }),
    )
    session.start('old-token')

    const error = await unwrap(api.POST('/auth/login', { body: { email: 'ana@example.com', password: 'mala' } })).catch(
      (reason: unknown) => reason,
    )
    await unwrap(
      api.POST('/auth/register', { body: { email: 'ana@example.com', password: 'secreta123', full_name: 'Ana', phone: '600000000' } }),
    ).catch(() => {})

    expect(normalizeError(error).message).toBe('El correo o la contraseña no son correctos.')
    expect(sent).toEqual([null, null])
    expect(session.token()).toBe('old-token')
    expect(session.endReason()).toBeNull()
  })
})

describe('protected routes', () => {
  it('send a visitor to the login and bring them back to where they were going', async () => {
    server.use(
      http.post(url('/auth/login'), () => HttpResponse.json({ access_token: 'jwt-123' })),
      http.get(url('/appointments/me'), () => HttpResponse.json([])),
    )
    const { user } = renderApp('/mis-citas')

    expect(await screen.findByRole('heading', { name: 'Entra en tu cuenta' })).toBeInTheDocument()
    await fillLogin(user, 'secreta123')

    expect(await screen.findByRole('heading', { name: 'Mis citas' })).toBeInTheDocument()
    expect(location()).toHaveTextContent('/mis-citas')
  })

  it('clear an expired session on 401 and remember the page', async () => {
    server.use(
      http.get(url('/auth/me'), () => HttpResponse.json({ detail: 'invalid or missing token' }, { status: 401 })),
      http.get(url('/appointments/me'), () => HttpResponse.json({ detail: 'invalid or missing token' }, { status: 401 })),
      http.post(url('/auth/login'), () => HttpResponse.json({ access_token: 'fresh' })),
    )
    const { user } = renderApp('/reservar?servicio=2', { signedIn: true })

    expect(await screen.findByText(/Tu sesión ha caducado/)).toBeInTheDocument()
    await waitFor(() => expect(session.token()).toBeNull())

    server.use(http.get(url('/auth/me'), () => HttpResponse.json({ id: 1 })))
    await fillLogin(user, 'secreta123')
    await waitFor(() => expect(location()).toHaveTextContent('/reservar?servicio=2'))
  })
})

describe('too many attempts', () => {
  const tooMany = () => HttpResponse.json({ detail: 'too many requests' }, { status: 429, headers: { 'Retry-After': '30' } })
  const MESSAGE = 'Demasiados intentos, espera unos 30 segundos e inténtalo de nuevo.'

  it('is explained on the login form, without retrying', async () => {
    let calls = 0
    server.use(http.post(url('/auth/login'), () => (calls++, tooMany())))
    const { user } = renderApp('/entrar', { patient: true })
    await fillLogin(user, 'secreta123')

    expect(await screen.findByRole('alert')).toHaveTextContent(MESSAGE)
    expect(location()).toHaveTextContent('/entrar')
    expect(calls).toBe(1)
  })

  it('is explained on the register form, without retrying or signing in', async () => {
    const calls: string[] = []
    server.use(
      http.post(url('/auth/register'), () => (calls.push('register'), tooMany())),
      http.post(url('/auth/login'), () => (calls.push('login'), tooMany())),
    )
    const { user } = renderApp('/registro', { patient: true })
    await user.type(await screen.findByLabelText('Nombre y apellidos'), 'Ana Prueba')
    await user.type(screen.getByLabelText('Correo'), 'ana@example.com')
    await user.type(screen.getByLabelText('Teléfono'), '600000000')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await user.click(screen.getByRole('checkbox', { name: 'He leído el aviso de privacidad' }))
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(MESSAGE)
    expect(location()).toHaveTextContent('/registro')
    expect(calls).toEqual(['register'])
  })
})
