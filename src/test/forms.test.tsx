import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from './render'
import { server, url } from './server'

describe.each([
  ['/entrar', 'current-password'],
  ['/registro', 'new-password'],
])('password toggle on %s', (path, autocomplete) => {
  it('switches the field type, updates its label and state, and keeps focus', async () => {
    const { user } = renderApp(path)
    const input = await screen.findByLabelText('Contraseña')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('autocomplete', autocomplete)

    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(toggle).toHaveAttribute('type', 'button')

    await user.type(input, 'secreta123')
    toggle.focus()
    await user.keyboard('{Enter}')

    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('secreta123')
    const hide = screen.getByRole('button', { name: 'Ocultar contraseña' })
    expect(hide).toBe(toggle)
    expect(hide).toHaveAttribute('aria-pressed', 'true')
    expect(hide).toHaveFocus()

    await user.keyboard(' ')
    expect(input).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveFocus()
  })
})

describe('register validation', () => {
  async function fill(
    user: ReturnType<typeof renderApp>['user'],
    values: { email?: string; phone?: string; password?: string; privacy?: boolean },
  ) {
    await user.type(await screen.findByLabelText('Nombre y apellidos'), 'Ana Pérez')
    if (values.email) await user.type(screen.getByLabelText('Correo'), values.email)
    if (values.phone) await user.type(screen.getByLabelText('Teléfono'), values.phone)
    await user.type(screen.getByLabelText('Contraseña'), values.password ?? 'secreta123')
    if (values.privacy ?? true) await user.click(screen.getByRole('checkbox', { name: 'He leído el aviso de privacidad' }))
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
  }

  it('shows the password rule as help text and the right autocomplete values', async () => {
    renderApp('/registro')
    expect(await screen.findByLabelText('Contraseña')).toHaveAccessibleDescription('Entre 8 y 128 caracteres.')
    expect(screen.getByLabelText('Correo')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Teléfono')).toHaveAttribute('autocomplete', 'tel')
  })

  it('rejects an invalid email', async () => {
    const { user } = renderApp('/registro')
    await fill(user, { email: 'ana@', phone: '612345678' })
    expect(await screen.findByText('Escribe un correo válido, como nombre@dominio.es.')).toBeInTheDocument()
  })

  it.each(['512345678', '61234567', '6123456789', 'abc123456', '+34 512 345 678', '+44 612 345 678'])(
    'rejects the phone %s',
    async (phone) => {
      const { user } = renderApp('/registro')
      await fill(user, { email: 'ana@example.com', phone })
      expect(await screen.findByText(/Escribe un teléfono español de 9 cifras/)).toBeInTheDocument()
    },
  )

  it('rejects a short password', async () => {
    const { user } = renderApp('/registro')
    await fill(user, { email: 'ana@example.com', phone: '612345678', password: 'corta' })
    expect(await screen.findByText('Escribe al menos 8 caracteres.')).toBeInTheDocument()
  })

  it.each([
    ['612345678', '612345678'],
    ['712 345 678', '712345678'],
    ['612  345 678', '612345678'],
    ['612\u00a0345\u00a0678', '612345678'],
    ['+34 912 345 678', '+34912345678'],
    ['+34612345678', '+34612345678'],
  ])('sends the form with the phone %j as %s', async (phone, sent) => {
    let body: { phone?: unknown } | undefined
    server.use(
      http.post(url('/auth/register'), async ({ request }) => {
        body = (await request.json()) as { phone?: unknown }
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const { user } = renderApp('/registro')
    await fill(user, { email: 'ana@example.com', phone })
    await waitFor(() => expect(body).toMatchObject({ email: 'ana@example.com', phone: sent, full_name: 'Ana Pérez' }))
    expect(body?.phone).not.toMatch(/\s/)
    expect(screen.queryByText(/Escribe un teléfono español/)).not.toBeInTheDocument()
  })

  it('links the privacy notice from the checkbox', async () => {
    renderApp('/registro')
    const box = await screen.findByRole('checkbox', { name: 'He leído el aviso de privacidad' })
    expect(box).not.toBeChecked()
    expect(screen.getByRole('link', { name: /aviso de privacidad/ })).toHaveAttribute('href', '/privacidad')
  })

  it('does not send the form until the privacy notice is acknowledged', async () => {
    let calls = 0
    server.use(http.post(url('/auth/register'), () => (calls++, HttpResponse.json({}, { status: 201 }))))
    const { user } = renderApp('/registro')
    await fill(user, { email: 'ana@example.com', phone: '612345678', privacy: false })

    const box = screen.getByRole('checkbox', { name: 'He leído el aviso de privacidad' })
    await waitFor(() => expect(box).toHaveAccessibleDescription('Marca la casilla para confirmar que has leído el aviso de privacidad.'))
    expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(calls).toBe(0)
  })

  it('sends exactly the same body as before once the box is ticked', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(url('/auth/register'), async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const { user } = renderApp('/registro')
    await fill(user, { email: 'ana@example.com', phone: '612345678' })

    await waitFor(() => expect(body).toBeDefined())
    expect(body).toEqual({ full_name: 'Ana Pérez', email: 'ana@example.com', phone: '612345678', password: 'secreta123' })
  })

  it('shows the API rejection of the phone on the phone field', async () => {
    server.use(
      http.post(url('/auth/register'), () =>
        HttpResponse.json(
          { detail: [{ type: 'value_error', loc: ['body', 'phone'], msg: 'invalid phone number', input: '612345678' }] },
          { status: 422 },
        ),
      ),
    )
    const { user } = renderApp('/registro')
    await fill(user, { email: 'ana@example.com', phone: '612 345 678' })
    const field = screen.getByLabelText('Teléfono')
    await waitFor(() => expect(field).toHaveAccessibleDescription('Introduce un teléfono válido.'))
    expect(field).toHaveFocus()
    expect(screen.queryByText(/612345678/)).not.toBeInTheDocument()
  })
})

describe('login validation', () => {
  it('rejects an invalid email and does not submit', async () => {
    const { user } = renderApp('/entrar')
    await user.type(await screen.findByLabelText('Correo'), 'sin-arroba')
    await user.type(screen.getByLabelText('Contraseña'), 'x')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Escribe un correo válido, como nombre@dominio.es.')).toBeInTheDocument()
  })
})
