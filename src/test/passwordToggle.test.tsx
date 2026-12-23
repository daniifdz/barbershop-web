import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from './render'

const SUBJECTS = ['contraseña actual', 'contraseña nueva', 'repetición de la contraseña nueva']

const toggles = (container: HTMLElement) =>
  within(container)
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => [button.getAttribute('aria-label'), button.getAttribute('aria-pressed')])

const hidden = (subject: string) => [`Mostrar ${subject}`, 'false']
const shown = (subject: string) => [`Ocultar ${subject}`, 'true']

describe('password toggles in the change password form', () => {
  it('each name says which password it shows', async () => {
    renderApp('/cuenta', { signedIn: true })
    const section = await screen.findByRole('region', { name: 'Cambiar contraseña' })
    expect(toggles(section)).toEqual(SUBJECTS.map(hidden))
  })

  it.each(SUBJECTS)('showing "%s" leaves the other two alone', async (subject) => {
    const { user } = renderApp('/cuenta', { signedIn: true })
    const section = await screen.findByRole('region', { name: 'Cambiar contraseña' })

    await user.click(within(section).getByRole('button', { name: `Mostrar ${subject}` }))
    expect(toggles(section)).toEqual(SUBJECTS.map((other) => (other === subject ? shown(other) : hidden(other))))
    expect(section.querySelectorAll('input[type="text"]')).toHaveLength(1)

    await user.click(within(section).getByRole('button', { name: `Ocultar ${subject}` }))
    expect(toggles(section)).toEqual(SUBJECTS.map(hidden))
  })

  it('keeps the subject out of the DOM and causes no React warning', async () => {
    const error = vi.spyOn(console, 'error')
    renderApp('/cuenta', { signedIn: true })
    const section = await screen.findByRole('region', { name: 'Cambiar contraseña' })
    for (const input of section.querySelectorAll('input')) expect(input).not.toHaveAttribute('togglesubject')
    expect(error).not.toHaveBeenCalled()
  })
})

describe('password toggle where there is only one password', () => {
  it.each([
    ['/entrar', 'Entra en tu cuenta'],
    ['/registro', 'Crea tu cuenta'],
  ])('keeps its plain name on %s', async (path, title) => {
    renderApp(path)
    await screen.findByRole('heading', { level: 1, name: title })
    expect(toggles(screen.getByRole('main'))).toEqual([hidden('contraseña')])
  })

  it('keeps its plain name in the delete account dialog', async () => {
    const { user } = renderApp('/cuenta', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: 'Borrar mi cuenta' }))
    expect(toggles(screen.getByRole('dialog'))).toEqual([hidden('contraseña')])
  })
})
