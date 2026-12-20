import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { session } from '../auth/session'
import { renderApp } from './render'
import { server, url } from './server'

const PASSWORD = 'mi-clave-secreta-42'
const location = () => screen.getByTestId('location')

function answer(status: number, detail?: string, headers?: Record<string, string>) {
  let calls = 0
  let body: unknown
  server.use(
    http.post(url('/auth/me/delete'), async ({ request }) => {
      calls++
      body = await request.json()
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json({ detail }, { status, headers })
    }),
  )
  return { calls: () => calls, body: () => body }
}

async function openDialog(user: ReturnType<typeof renderApp>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Borrar mi cuenta' }))
  return screen.getByRole('dialog', { name: '¿Borrar tu cuenta?' })
}

async function confirm(user: ReturnType<typeof renderApp>['user'], password = PASSWORD) {
  const dialog = await openDialog(user)
  if (password) await user.type(within(dialog).getByLabelText('Contraseña'), password)
  await user.click(within(dialog).getByRole('button', { name: 'Borrar mi cuenta' }))
  return dialog
}

/** The password must never be shown or logged. */
function expectPasswordNowhere(log: ReturnType<typeof vi.spyOn>[]) {
  expect(document.body.textContent).not.toContain(PASSWORD)
  for (const spy of log) expect(JSON.stringify(spy.mock.calls)).not.toContain(PASSWORD)
}

function spyConsole() {
  return (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method))
}

describe('account page', () => {
  it('is reached from the header when signed in', async () => {
    const { user } = renderApp('/', { signedIn: true })
    await user.click(await screen.findByRole('link', { name: 'Mi cuenta' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Mi cuenta' })).toBeInTheDocument()
    expect(location()).toHaveTextContent('/cuenta')
    expect(document.title).toBe('Barbería: mi cuenta')
  })

  it('asks to sign in first', async () => {
    renderApp('/cuenta')
    await waitFor(() => expect(location()).toHaveTextContent('/entrar'))
  })
})

describe('delete account dialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('explains what happens, moves focus inside and asks for the password', async () => {
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await openDialog(user)
    expect(dialog).toHaveTextContent(
      'Se borrarán tus datos personales y se cancelarán tus citas futuras. No se puede deshacer.',
    )
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    const password = within(dialog).getByLabelText('Contraseña')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Borrar mi cuenta' })).toBeInTheDocument()
  })

  it('closes with Escape and gives focus back to the button that opened it', async () => {
    const calls = answer(204).calls
    const { user } = renderApp('/cuenta', { signedIn: true })
    const opener = await screen.findByRole('button', { name: 'Borrar mi cuenta' })
    await openDialog(user)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
    expect(calls()).toBe(0)
  })

  it('closes with Cancelar without deleting anything', async () => {
    const calls = answer(204).calls
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await openDialog(user)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(calls()).toBe(0)
    expect(session.token()).toBe('test-token')
  })

  it('asks for the password before sending anything', async () => {
    const calls = answer(204).calls
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await confirm(user, '')
    await waitFor(() => expect(within(dialog).getByLabelText('Contraseña')).toHaveAccessibleDescription('Escribe tu contraseña.'))
    expect(calls()).toBe(0)
  })

  it('on success ends the session, empties the cache and goes home with a notice', async () => {
    const log = spyConsole()
    const request = answer(204)
    const { user, client } = renderApp('/cuenta', { signedIn: true })
    await screen.findByRole('heading', { level: 1, name: 'Mi cuenta' })
    client.setQueryData(['private'], 'ana')

    await confirm(user)

    expect(await screen.findByText('Tu cuenta se ha borrado.')).toBeInTheDocument()
    expect(request.body()).toEqual({ password: PASSWORD })
    expect(session.token()).toBeNull()
    expect(client.getQueryData(['private'])).toBeUndefined()
    expect(location()).toHaveTextContent(/^\/$/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument()
    expectPasswordNowhere(log)
  })

  it('on 403 marks the password as wrong and keeps the session', async () => {
    const log = spyConsole()
    answer(403, 'incorrect password')
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await confirm(user)

    const field = within(dialog).getByLabelText('Contraseña')
    await waitFor(() => expect(field).toHaveAccessibleDescription('Contraseña incorrecta.'))
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(session.token()).toBe('test-token')
    expect(location()).toHaveTextContent('/cuenta')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expectPasswordNowhere(log)
  })

  it('on 429 says how long to wait', async () => {
    const log = spyConsole()
    answer(429, 'too many requests', { 'Retry-After': '30' })
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await confirm(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Demasiados intentos, espera unos 30 segundos e inténtalo de nuevo.',
    )
    expect(session.token()).toBe('test-token')
    expectPasswordNowhere(log)
  })

  it('on 409 explains that staff accounts cannot be deleted here', async () => {
    const log = spyConsole()
    answer(409, 'staff accounts cannot be deleted')
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await confirm(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Las cuentas de barbero y administrador no se pueden borrar desde aquí.',
    )
    expect(session.token()).toBe('test-token')
    expectPasswordNowhere(log)
  })

  it('on 401 behaves like any expired session', async () => {
    const log = spyConsole()
    answer(401, 'invalid or missing token')
    const { user } = renderApp('/cuenta', { signedIn: true })
    await confirm(user)

    expect(await screen.findByText(/Tu sesión ha caducado/)).toBeInTheDocument()
    expect(session.token()).toBeNull()
    expect(location()).toHaveTextContent('/entrar')
    expectPasswordNowhere(log)
  })

  it('on any other error shows the generic message', async () => {
    const log = spyConsole()
    answer(500, 'boom')
    const { user } = renderApp('/cuenta', { signedIn: true })
    const dialog = await confirm(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Algo ha fallado por nuestra parte. Inténtalo de nuevo en unos minutos.',
    )
    expect(session.token()).toBe('test-token')
    expectPasswordNowhere(log)
  })
})
