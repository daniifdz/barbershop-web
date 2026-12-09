import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// jsdom does no layout, so the placement of the fixed notice is checked in the stylesheet itself.
// (Measured in a real browser at 320-1920 px, with the long ad-blocker text, as well.)
const css = readFileSync('src/styles/app.css', 'utf8')
function rule(selector: string) {
  const start = css.indexOf(`
${selector} {`)
  return start < 0 ? '' : css.slice(start, css.indexOf('}', start))
}

describe('server notice placement', () => {
  const box = rule('.server-notice')
  const text = rule('.server-notice p')

  it('is fixed and sets both edges, clearing the device safe areas', () => {
    expect(box).toMatch(/position:\s*fixed/)
    expect(box).toMatch(/left:\s*max\(var\(--s-4\),\s*env\(safe-area-inset-left\)\)/)
    expect(box).toMatch(/right:\s*max\(var\(--s-4\),\s*env\(safe-area-inset-right\)\)/)
    expect(box).not.toMatch(/transform|translate/)
  })

  it('wraps a long text instead of growing past the viewport', () => {
    expect(text).toMatch(/min-width:\s*0/)
    expect(text).toMatch(/max-width:\s*min\(100%/)
    expect(text).toMatch(/overflow-wrap:\s*anywhere/)
    expect(text).toMatch(/flex-wrap:\s*wrap/)
  })
})
