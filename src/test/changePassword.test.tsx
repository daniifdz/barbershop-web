import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, unwrap } from '../api/client'
import { normalizeError } from '../api/errors'
import { PASSWORD_MAX, PASSWORD_MIN } from '../auth/schemas'
import { session } from '../auth/session'
import { renderApp } from './render'
import { server, url } from './server'

const CURRENT = 'clave-temporal-42'
const NEW = 'mi-clave-nueva-77'
const DIFFERENT = 'La nueva contraseña debe ser distinta de la actual.'
const SAME_DETAIL = 'new password must be different from the current one'
const location = () => screen.getByTestId('location')

type User = ReturnType<typeof renderApp>['user']

function answer(status: number, detail?: unknown, headers?: Record<string, string>) {
  let calls = 0
  let body: unknown
  server.use(
    http.post(url('/auth/me/password'), async ({ request }) => {
      calls++
      body = await request.json()
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json({ detail }, { status, headers })
    }),
  )
  return { calls: () => calls, body: () => body }
}

const section = () => screen.findByRole('region', { name: 'Cambiar contraseña' })

async function form() {
  const region = within(await section())
  return {
    region,
    current: region.getByLabelText('Contraseña actual'),
    next: region.getByLabelText('Nueva contraseña'),
    repeat: region.getByLabelText('Repite la nueva contraseña'),
    submit: region.getByRole('button', { name: 'Cambiar contraseña' }),
  }
}

type Values = { current?: string; next?: string; repeat?: string }

async function send(user: User, { current = CURRENT, next = NEW, repeat = next }: Values = {}) {
  const fields = await form()
  // Pasted, not typed: the longest password would take seconds key by key.
  for (const [field, value] of [[fields.current, current], [fields.next, next], [fields.repeat, repeat]] as const) {
    await user.click(field)
    if (value) await user.paste(value)
  }
  await user.click(fields.submit)
  return fields
}

/** Marked as wrong, described by its message and focused. */
async function expectFieldError(field: HTMLElement, message: string) {
  await waitFor(() => expect(field).toHaveAccessibleDescription(expect.stringContaining(message)))
  expect(field).toHaveAttribute('aria-invalid', 'true')
  expect(field).toHaveFocus()
}

function expectStillSignedIn() {
  expect(session.token()).toBe('test-token')
  expect(location()).toHaveTextContent(/^\/cuenta$/)
}

describe('change password', () => {
  let log: ReturnType<typeof vi.spyOn>[]

  beforeEach(() => {
    log = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method))
  })

  // Whatever the outcome, no password may be shown, stored or logged.
  afterEach(() => {
    const seen = [
      document.body.textContent,
      JSON.stringify(Object.entries(localStorage)),
      JSON.stringify(Object.entries(sessionStorage)),
      ...log.map((spy) => JSON.stringify(spy.mock.calls)),
    ].join('\n')
    vi.restoreAllMocks()
    expect(seen).not.toContain(CURRENT)
    expect(seen).not.toContain(NEW)
  })

  it('comes before deleting the account and labels three password fields', async () => {
    renderApp('/cuenta', { signedIn: true })
    const { region, current, next, repeat } = await form()

    expect(region.getByText('Si te han dado una contraseña temporal, cámbiala aquí.')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Cambiar contraseña',
      'Borrar mi cuenta',
    ])
    for (const field of [current, next, repeat]) expect(field).toHaveAttribute('type', 'password')
    expect(current).toHaveAttribute('autocomplete', 'current-password')
    expect(next).toHaveAttribute('autocomplete', 'new-password')
    expect(repeat).toHaveAttribute('autocomplete', 'new-password')
  })

  it('on success sends only the two passwords, empties the form and keeps the session', async () => {
    const request = answer(204)
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region, current, next, repeat } = await send(user)

    expect(await region.findByRole('status')).toHaveTextContent('Contraseña cambiada.')
    expect(request.body()).toEqual({ current_password: CURRENT, new_password: NEW })
    expect(request.calls()).toBe(1)
    for (const field of [current, next, repeat]) {
      expect(field).toHaveValue('')
      expect(field).not.toHaveAttribute('aria-invalid')
    }
    expectStillSignedIn()
  })

  it('starts afresh after a success: typing again shows no error and a new attempt drops the notice', async () => {
    const request = answer(204)
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region, next, submit } = await send(user)
    await region.findByRole('status')

    await user.type(next, 'abc')
    expect(next).not.toHaveAttribute('aria-invalid')

    await user.click(submit)
    await waitFor(() => expect(region.queryByRole('status')).not.toBeInTheDocument())
    expect(request.calls()).toBe(1)
  })

  it('on 403 marks the current password, keeps the session and what was typed', async () => {
    answer(403, 'incorrect password')
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region, current, next, repeat } = await send(user)

    await expectFieldError(current, 'Contraseña incorrecta.')
    expect(next).toHaveValue(NEW)
    expect(repeat).toHaveValue(NEW)
    expect(region.queryByRole('status')).not.toBeInTheDocument()
    expectStillSignedIn()
  })

  it('on a 422 list shows the rule on the new password', async () => {
    answer(422, [
      { type: 'string_too_short', loc: ['body', 'new_password'], msg: 'String should have at least 12 characters', ctx: { min_length: 12 } },
    ])
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { next } = await send(user)

    await expectFieldError(next, 'Escribe al menos 12 caracteres.')
    expectStillSignedIn()
  })

  it('on a 422 list with both passwords focuses the first one', async () => {
    answer(422, [
      { type: 'value_error', loc: ['body', 'new_password'], msg: 'Value error' },
      { type: 'string_too_long', loc: ['body', 'current_password'], msg: 'String should…', ctx: { max_length: 128 } },
    ])
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { current, next } = await send(user)

    await expectFieldError(current, 'Usa como máximo 128 caracteres.')
    expect(next).toHaveAccessibleDescription(expect.stringContaining('Revisa este campo.'))
  })

  it('on a 422 text about reusing the password marks the new one', async () => {
    answer(422, SAME_DETAIL)
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { next } = await send(user)

    await expectFieldError(next, DIFFERENT)
    expectStillSignedIn()
  })

  it('on 429 says how long to wait', async () => {
    answer(429, 'too many requests', { 'Retry-After': '900' })
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region } = await send(user)

    expect(await region.findByRole('alert')).toHaveTextContent(
      'Demasiados intentos, espera unos 15 minutos e inténtalo de nuevo.',
    )
    expectStillSignedIn()
  })

  it('on 401 behaves like any expired session', async () => {
    answer(401, 'invalid or missing token')
    const { user } = renderApp('/cuenta', { signedIn: true })
    await send(user)

    expect(await screen.findByText(/Tu sesión ha caducado/)).toBeInTheDocument()
    expect(session.token()).toBeNull()
    expect(location()).toHaveTextContent('/entrar')
  })

  it('on any other error shows the generic message', async () => {
    answer(500, 'boom')
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region } = await send(user)

    expect(await region.findByRole('alert')).toHaveTextContent('Algo ha fallado por nuestra parte.')
    expectStillSignedIn()
  })

  it.each([
    ['an empty current password', { current: '' }, 'current', 'Escribe tu contraseña actual.'],
    ['a short new password', { next: 'a'.repeat(PASSWORD_MIN - 1) }, 'next', `Escribe al menos ${PASSWORD_MIN} caracteres.`],
    ['a long new password', { next: 'a'.repeat(PASSWORD_MAX + 1) }, 'next', `Usa como máximo ${PASSWORD_MAX} caracteres.`],
    ['a different repetition', { repeat: 'otra-cosa-distinta' }, 'repeat', 'Las contraseñas no coinciden.'],
    ['an empty repetition', { repeat: '' }, 'repeat', 'Las contraseñas no coinciden.'],
    ['the same password again', { next: CURRENT }, 'next', DIFFERENT],
  ] as const)('rejects %s without calling the API', async (_, values, field, message) => {
    const request = answer(204)
    const { user } = renderApp('/cuenta', { signedIn: true })
    const fields = await send(user, values)

    await expectFieldError(fields[field], message)
    expect(request.calls()).toBe(0)
  })

  it('clears the repetition error when the new password is corrected to match it', async () => {
    answer(204)
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { next, repeat } = await send(user, { next: NEW.slice(0, -1), repeat: NEW })
    await expectFieldError(repeat, 'Las contraseñas no coinciden.')

    await user.type(next, NEW.slice(-1))
    await waitFor(() => expect(repeat).not.toHaveAttribute('aria-invalid'))
  })

  it('moves focus to the notice after every success', async () => {
    answer(204)
    const { user } = renderApp('/cuenta', { signedIn: true })
    for (let time = 1; time <= 2; time++) {
      const { region } = await send(user)
      const notice = await region.findByText('Contraseña cambiada.')
      await waitFor(() => expect(notice).toHaveFocus())
      expect(notice).toHaveAttribute('role', 'status')
    }
  })

  it.each([
    ['403', 403, 'incorrect password', 'current', 'Contraseña incorrecta.'],
    ['422', 422, SAME_DETAIL, 'next', DIFFERENT],
  ] as const)('on a %s after a success focuses the field, not the notice', async (_, status, detail, field, message) => {
    answer(204)
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region } = await send(user)
    await region.findByRole('status')

    answer(status, detail)
    const fields = await send(user)
    await expectFieldError(fields[field], message)
    expect(region.queryByText('Contraseña cambiada.')).not.toBeInTheDocument()
  })

  it('cannot be sent twice while it is being sent', async () => {
    let calls = 0
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post(url('/auth/me/password'), async () => {
        calls++
        await held
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = renderApp('/cuenta', { signedIn: true })
    const { region, submit } = await send(user)

    await waitFor(() => expect(submit).toBeDisabled())
    await user.click(submit)
    release()

    expect(await region.findByRole('status')).toHaveTextContent('Contraseña cambiada.')
    expect(submit).toBeEnabled()
    expect(calls).toBe(1)
  })
})

describe('normalizeError on a real 422 whose detail is a text', () => {
  const failure = async () => {
    try {
      await unwrap(api.POST('/auth/me/password', { body: { current_password: CURRENT, new_password: CURRENT } }))
    } catch (error) {
      return normalizeError(error)
    }
    throw new Error('expected the request to fail')
  }

  it('puts the known one on the new password', async () => {
    answer(422, SAME_DETAIL)
    expect(await failure()).toEqual({ message: DIFFERENT, fields: { new_password: DIFFERENT } })
  })

  it('gives a neutral message to an unknown one', async () => {
    answer(422, 'something odd')
    expect(await failure()).toEqual({ message: 'Revisa los datos e inténtalo de nuevo.', fields: {} })
  })
})
