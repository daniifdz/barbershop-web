import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { shop } from '../content/shop'
import { renderApp } from './render'

const SECTIONS = [
  'Responsable',
  'Qué datos guardamos',
  'Para qué',
  'Base legal',
  'Cuánto tiempo',
  'Quién trata tus datos',
  'Tu sesión',
  'Tus derechos',
  'Proyecto de demostración',
]

describe('privacy notice', () => {
  const email = shop.email
  afterEach(() => {
    shop.email = email
  })

  it('shows every section, the business name and the contact email', async () => {
    renderApp('/privacidad')
    const main = await screen.findByRole('main')
    expect(within(main).getByRole('heading', { level: 1, name: 'Aviso de privacidad' })).toBeInTheDocument()
    expect(within(main).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(SECTIONS)
    expect(main).toHaveTextContent('Barbería. Contacto:')
    expect(within(main).getAllByRole('link', { name: shop.email })[0]).toHaveAttribute('href', `mailto:${shop.email}`)
    expect(main).toHaveTextContent('Agencia Española de Protección de Datos')
    expect(document.body).not.toHaveTextContent(/undefined|null/)
    expect(document.title).toBe('Barbería: aviso de privacidad')
  })

  it('says where the session is really kept', async () => {
    renderApp('/privacidad')
    const section = (await screen.findByRole('heading', { name: 'Tu sesión' })).parentElement!
    expect(section).toHaveTextContent('localStorage')
  })

  it('hides the contact email when there is none', async () => {
    shop.email = ''
    renderApp('/privacidad')
    const main = await screen.findByRole('main')
    expect(within(main).getByRole('heading', { level: 1, name: 'Aviso de privacidad' })).toBeInTheDocument()
    expect(main).not.toHaveTextContent('Contacto:')
    expect(within(main).queryByRole('link', { name: /@/ })).not.toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/undefined|null|mailto/)
  })

  it.each([
    ['/', false],
    ['/mis-citas', true],
    ['/privacidad', false],
  ])('is linked from the footer of %s', async (path, signedIn) => {
    renderApp(path, { signedIn })
    const footer = await screen.findByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Privacidad' })).toHaveAttribute('href', '/privacidad')
  })
})
