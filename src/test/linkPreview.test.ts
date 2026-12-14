import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { shop } from '../content/shop'

// Link previews are read from the static HTML, so it is checked as written.
const html = readFileSync('index.html', 'utf8')
const page = new DOMParser().parseFromString(html, 'text/html')
const meta = (selector: string) => page.querySelector(selector)?.getAttribute('content')

describe('link preview metadata', () => {
  it('does not place the shop anywhere else', () => {
    expect(html).not.toMatch(/Madrid|Chamberí/i)
  })

  it('names the city the site shows', () => {
    expect(page.title).toContain(shop.city)
    expect(meta('meta[name="description"]')).toContain(shop.city)
    expect(meta('meta[property="og:title"]')).toContain(shop.city)
    expect(meta('meta[property="og:description"]')).toContain(shop.city)
  })

  it('points og:url at the deployed site', () => {
    expect(meta('meta[property="og:url"]')).toBe('https://barbershop-web-df.vercel.app')
  })
})
