import * as React from 'react'
import { PrismHeatmap, type PrismHeatmapDatum } from '@/components/ui/prism-heatmap'

const DAY = 86_400_000

/** Deterministic activity for one year ending on `end`. */
function generate(end: string, seed: number): PrismHeatmapDatum[] {
  let s = seed
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const last = Date.parse(`${end}T00:00:00Z`)
  return Array.from({ length: 364 }, (_, i) => {
    const time = last - (363 - i) * DAY
    const weekday = new Date(time).getUTCDay()
    const busy = weekday === 0 || weekday === 6 ? 0.35 : 1
    const wave = 0.6 + 0.4 * Math.sin(i / 19)
    const r = rand()
    const count = r < 0.22 * (2 - busy) ? 0 : Math.round(rand() ** 2 * 14 * busy * wave + r * 2)
    return { date: new Date(time).toISOString().slice(0, 10), count }
  })
}

const YEARS = {
  '2025': generate('2025-12-27', 7),
  '2026': generate('2026-12-18', 42),
}

const busiest = (data: PrismHeatmapDatum[]) =>
  data.reduce((a, b) => (b.count > a.count ? b : a)).date

export function PrismHeatmapPanel() {
  const [year, setYear] = React.useState<keyof typeof YEARS>('2026')
  const data = YEARS[year]
  const [focused, setFocused] = React.useState(data[data.length - 1].date)

  React.useEffect(() => {
    const id = setTimeout(() => setFocused(YEARS['2026'][YEARS['2026'].length - 23].date), 350)
    return () => clearTimeout(id)
  }, [])

  const pick = (y: keyof typeof YEARS) => {
    setYear(y)
    setFocused(YEARS[y][YEARS[y].length - 1].date)
  }

  return (
    <div
      className="mx-auto flex w-full flex-col items-center gap-4 py-10"
      style={{
        ['--color-card' as string]: '#101318',
        ['--color-border' as string]: 'rgba(240, 238, 232, 0.14)',
        ['--color-foreground' as string]: '#f0eee8',
        ['--color-muted-foreground' as string]: '#9399a8',
        ['--color-primary' as string]: '#ff4d2e',
        ['--color-primary-foreground' as string]: '#ffffff',
      }}
    >
      <div className="w-full max-w-3xl">
        <PrismHeatmap
          label="Prism Activity Lens"
          magnification={2.4}
          dispersion={0.4}
          data={data}
          focused={focused}
          onFocusChange={setFocused}
        />
      </div>
      <div
        className="flex flex-wrap items-center justify-center gap-1 rounded-full border p-1"
        style={{
          borderColor: 'rgba(240, 238, 232, 0.14)',
          background: '#101318',
        }}
      >
        {(Object.keys(YEARS) as (keyof typeof YEARS)[]).map((y) => {
          const active = year === y
          return (
            <button
              key={y}
              type="button"
              aria-pressed={active}
              onClick={() => pick(y)}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors"
              style={{
                background: active ? '#ff4d2e' : 'transparent',
                color: active ? '#ffffff' : '#9399a8',
                cursor: 'pointer',
              }}
            >
              {y}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setFocused(busiest(data))}
          className="rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors hover:text-white"
          style={{
            color: '#f0eee8',
            cursor: 'pointer',
          }}
        >
          Busiest day
        </button>
      </div>
    </div>
  )
}
