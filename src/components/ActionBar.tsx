import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'

/** Phone only: repeats the main action once no other copy of it is on screen. */
export function ActionBar() {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const twins = document.querySelectorAll('[data-book]')
    const visible = new Set<Element>()
    let pastHero = false
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
        if (entry.target === twins[0]) pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0
      }
      setShown(pastHero && visible.size === 0)
    })
    twins.forEach((twin) => observer.observe(twin))
    return () => observer.disconnect()
  }, [])

  return createPortal(
    <nav className="actionbar" aria-label="Acción rápida" data-bar={shown ? 'shown' : 'hidden'} inert={!shown}>
      <Link className="btn btn--primary" to="/reservar">
        Reservar cita
      </Link>
    </nav>,
    document.body,
  )
}
