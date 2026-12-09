import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, addMonths, formatDay, formatMonth, weekday, type Day } from '../lib/time'

const WEEKDAYS = [
  ['L', 'lunes'],
  ['M', 'martes'],
  ['X', 'miércoles'],
  ['J', 'jueves'],
  ['V', 'viernes'],
  ['S', 'sábado'],
  ['D', 'domingo'],
]

interface Props {
  min: Day
  max: Day
  selected?: Day
  onSelect: (day: Day) => void
}

const monthOf = (day: Day) => day.slice(0, 7)

/** Month grid with one tab stop: arrows move by day and week, PageUp and PageDown by month. */
export function Calendar({ min, max, selected, onSelect }: Props) {
  const [active, setActive] = useState<Day>(selected ?? min)
  const grid = useRef<HTMLTableElement>(null)
  const moveFocus = useRef(false)

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${active}"]`)?.focus()
  }, [active])

  const clamp = (day: Day) => (day < min ? min : day > max ? max : day)
  const first = `${monthOf(active)}-01`
  const length = Number(addDays(addMonths(first, 1), -1).slice(8))
  const cells: (Day | null)[] = [
    ...Array<null>(weekday(first)).fill(null),
    ...Array.from({ length }, (_, index) => addDays(first, index)),
  ]
  while (cells.length % 7) cells.push(null)

  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, () => Day> = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      Home: () => addDays(active, -weekday(active)),
      End: () => addDays(active, 6 - weekday(active)),
      PageUp: () => addMonths(active, -1),
      PageDown: () => addMonths(active, 1),
    }
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    const next = clamp(step())
    if (next === active) return
    moveFocus.current = true
    setActive(next)
  }

  return (
    <div className="calendar">
      <div className="calendar__head">
        <p className="calendar__month" aria-live="polite">
          {formatMonth(active)}
        </p>
        <button
          type="button"
          className="icon-button"
          aria-label="Mes anterior"
          disabled={monthOf(active) <= monthOf(min)}
          onClick={() => setActive(clamp(addMonths(active, -1)))}
        >
          ‹
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Mes siguiente"
          disabled={monthOf(active) >= monthOf(max)}
          onClick={() => setActive(clamp(addMonths(active, 1)))}
        >
          ›
        </button>
      </div>
      <table ref={grid} className="calendar__grid" aria-label={`Días de ${formatMonth(active)}`}>
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long]) => (
              <th key={long} scope="col" abbr={long}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, week) => (
            <tr key={week}>
              {cells.slice(week * 7, week * 7 + 7).map((day, index) => (
                <td key={day ?? `empty-${index}`}>
                  {day && (
                    <button
                      type="button"
                      className="calendar__day"
                      data-day={day}
                      disabled={day < min || day > max}
                      tabIndex={day === active ? 0 : -1}
                      aria-pressed={day === selected}
                      aria-current={day === min ? 'date' : undefined}
                      aria-label={formatDay(day)}
                      onKeyDown={onKeyDown}
                      onClick={() => {
                        setActive(day)
                        onSelect(day)
                      }}
                    >
                      {Number(day.slice(8))}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
