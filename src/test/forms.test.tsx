import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './render'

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
