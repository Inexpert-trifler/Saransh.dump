"use client"

import * as React from "react"

/**
 * PrismHeatmap — an activity heatmap with a liquid-glass lens.
 *
 * A GitHub-style grid (weeks × weekdays) shades each day in five steps of the
 * primary colour. A glass lens springs in two dimensions to the hovered or
 * focused day. It magnifies the cells beneath it and reveals each day's exact
 * count and date ("7 · Dec 14"), which are too small to read anywhere else. The
 * image splits into RGB channels for chromatic dispersion; faster moves stretch
 * the lens along its path and spread the colours further.
 *
 * The grid is a WAI-ARIA grid: arrow keys move by day (up/down) and week
 * (left/right), Home/End jump to the first/last day. It fills its container's
 * width, shows the most recent weeks that fit, and pans to keep the focused
 * day in view.
 */

export type PrismHeatmapDatum = { date: string; count: number }

export type PrismHeatmapProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  data: PrismHeatmapDatum[]
  /** Five ascending count thresholds for intensity levels 1–5. Derived from the data when omitted. */
  levels?: [number, number, number, number, number]
  /** Focused day as an ISO date (YYYY-MM-DD). Defaults to the latest day. */
  focused?: string
  defaultFocused?: string
  onFocusChange?: (date: string) => void
  label?: string
  locale?: string
  /** Lens zoom factor. */
  magnification?: number
  /** Chromatic dispersion strength, 0–1. */
  dispersion?: number
}

const PAD = 20
const LABEL_W = 28
const GAP = 3
const HEAD = 50
const MONTH_H = 16
const FOOT = 36
const MIN_CELL = 9
const MAX_CELL = 14
const D = 72
const STIFFNESS = 180
const DAMPING = 20
const DAY_MS = 86_400_000
const SHADES = [0, 10, 30, 55, 80, 100]
const CHANNELS = ["r", "g", "b"] as const
const CHANNEL_MATRIX = {
  r: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
  g: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
  b: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
}
const HIGHLIGHT = {
  background: [
    "radial-gradient(ellipse 38% 22% at 38% 18%, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0))",
    "radial-gradient(ellipse 40% 18% at 60% 88%, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0))",
    "radial-gradient(circle, rgb(255 255 255 / 0) 60%, rgb(255 255 255 / 0.1) 76%, rgb(0 0 0 / 0.16) 100%)",
  ].join(", "),
  boxShadow:
    "inset 0 0 0 1px rgb(255 255 255 / 0.45), inset 0 1.5px 1px rgb(255 255 255 / 0.7), inset 0 -6px 12px -4px rgb(0 0 0 / 0.25)",
}

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Days since the Unix epoch for an ISO date, in UTC. */
const toDay = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS)
}
const toIso = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10)
/** 0 = Sunday. 1970-01-01 was a Thursday. */
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7

const shade = (level: number, alpha = SHADES[level]) =>
  level === 0
    ? "color-mix(in oklab, var(--color-foreground, #f0eee8) 8%, transparent)"
    : `color-mix(in oklab, var(--color-primary, #ff4d2e) ${alpha}%, transparent)`

type Cell = { day: number; count: number; level: number; col: number; row: number }

type Layout = {
  cell: number
  pitch: number
  cells: Cell[]
  months: { col: number; text: string }[]
  height: number
  first: number
  last: number
}

type SceneProps = {
  layout: Layout
  label?: string
  readout: string
  total: string
  fmt: Intl.DateTimeFormat
  /** Lens copies: the exact count and date inside every cell. */
  detail?: boolean
}

const cellX = (l: Layout, col: number) => PAD + LABEL_W + col * l.pitch
const cellY = (l: Layout, row: number) => HEAD + MONTH_H + row * l.pitch

const Scene = React.memo(function Scene({ layout, label, readout, total, fmt, detail }: SceneProps) {
  const { cell } = layout
  return (
    <div
      className={detail ? "absolute inset-0" : "absolute inset-0 rounded-xl"}
      style={{ background: "var(--color-card, #12151c)" }}
    >
      <div className="absolute flex items-baseline justify-between gap-3" style={{ left: PAD, right: PAD, top: 16 }}>
        <span
          className="truncate text-[11px] uppercase tracking-[0.2em]"
          style={{ color: "var(--color-muted-foreground, #9399a8)" }}
        >
          {label}
        </span>
        <span
          className="shrink-0 text-base font-semibold tabular-nums tracking-tight"
          style={{ color: "var(--color-foreground, #f0eee8)" }}
        >
          {readout}
        </span>
      </div>
      {layout.months.map((m) => (
        <span
          key={m.col}
          className="absolute text-[10px]"
          style={{
            left: cellX(layout, m.col),
            top: HEAD,
            color: "var(--color-muted-foreground, #9399a8)",
          }}
        >
          {m.text}
        </span>
      ))}
      {[1, 3, 5].map((row) => (
        <span
          key={row}
          className="absolute text-[10px] leading-none"
          style={{
            left: PAD,
            top: cellY(layout, row) + cell / 2 - 5,
            color: "var(--color-muted-foreground, #9399a8)",
          }}
        >
          {["", "Mon", "", "Wed", "", "Fri", ""][row]}
        </span>
      ))}
      {layout.cells.map((c) => (
        <div
          key={c.day}
          className="absolute flex flex-col items-center justify-center overflow-hidden rounded-[3px] leading-none"
          style={{
            left: cellX(layout, c.col),
            top: cellY(layout, c.row),
            width: cell,
            height: cell,
            background: shade(c.level),
          }}
        >
          {detail && (
            <>
              <span
                className="font-semibold tabular-nums"
                style={{
                  fontSize: cell * 0.42,
                  color: c.level >= 3 ? "var(--color-primary-foreground, #fff)" : "var(--color-foreground, #f0eee8)",
                }}
              >
                {c.count}
              </span>
              <span
                className="whitespace-nowrap tabular-nums"
                style={{
                  fontSize: cell * 0.26,
                  color: c.level >= 3 ? "var(--color-primary-foreground, #fff)" : "var(--color-muted-foreground, #9399a8)",
                }}
              >
                {fmt.format(c.day * DAY_MS)}
              </span>
            </>
          )}
        </div>
      ))}
      <div
        className="absolute flex items-center justify-between text-[11px]"
        style={{
          left: PAD,
          right: PAD,
          top: layout.height - FOOT + 10,
          color: "var(--color-muted-foreground, #9399a8)",
        }}
      >
        <span className="tabular-nums">{total}</span>
        <span className="flex items-center gap-1">
          Less
          {SHADES.map((_, level) => (
            <span key={level} className="inline-block size-2.5 rounded-[2px]" style={{ background: shade(level) }} />
          ))}
          More
        </span>
      </div>
    </div>
  )
})

export function PrismHeatmap({
  data,
  levels,
  focused: focusedProp,
  defaultFocused,
  onFocusChange,
  label = "Activity",
  locale = "en-US",
  magnification = 2.4,
  dispersion = 0.4,
  className,
  style,
  ...props
}: PrismHeatmapProps) {
  const uid = React.useId().replace(/[^\w-]/g, "")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const lensRef = React.useRef<HTMLDivElement>(null)
  const squashRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const layerRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const cellRefs = React.useRef(new Map<number, HTMLDivElement>())
  const [width, setWidth] = React.useState(0)
  const [hovered, setHovered] = React.useState<number | null>(null)
  const [pressed, setPressed] = React.useState(false)
  const [inner, setInner] = React.useState(defaultFocused)
  const focusRequest = React.useRef(false)

  React.useEffect(() => {
    const el = rootRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fmt = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }),
    [locale],
  )
  const fmtLong = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
    [locale],
  )
  const fmtMonth = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }),
    [locale],
  )

  const counts = React.useMemo(() => {
    const map = new Map<number, number>()
    for (const d of data) {
      const day = toDay(d.date)
      if (Number.isFinite(day)) map.set(day, (map.get(day) ?? 0) + d.count)
    }
    return map
  }, [data])

  const total = React.useMemo(() => [...counts.values()].reduce((a, b) => a + b, 0), [counts])

  const requested = focusedProp ?? inner
  const requestedDay = requested !== undefined ? toDay(requested) : NaN
  const startRef = React.useRef<number | null>(null)

  const layout = React.useMemo<Layout | null>(() => {
    if (!counts.size || !width) return null
    const days = [...counts.keys()]
    const first = Math.min(...days)
    const last = Math.max(...days)
    const max = Math.max(...counts.values(), 1)
    const thresholds = levels ?? [1, max * 0.2, max * 0.4, max * 0.6, max * 0.8]
    const level = (n: number) => (n <= 0 ? 0 : Math.max(1, thresholds.filter((t) => n >= t).length))
    const lastCol = last - weekday(last)
    const totalWeeks = Math.floor((lastCol - (first - weekday(first))) / 7) + 1
    const avail = width - PAD * 2 - LABEL_W
    const cell = clamp(Math.floor((avail + GAP) / totalWeeks) - GAP, MIN_CELL, MAX_CELL)
    const pitch = cell + GAP
    const weeks = Math.max(1, Math.min(totalWeeks, Math.floor((avail + GAP) / pitch)))
    const firstCol = first - weekday(first)
    const latestStart = lastCol - (weeks - 1) * 7
    let startCol = clamp(startRef.current ?? latestStart, firstCol, latestStart)
    if (Number.isFinite(requestedDay) && requestedDay >= first && requestedDay <= last) {
      const col = requestedDay - weekday(requestedDay)
      if (col < startCol) startCol = col
      else if (col > startCol + (weeks - 1) * 7) startCol = col - (weeks - 1) * 7
    }
    startCol = clamp(startCol, firstCol, latestStart)
    startRef.current = startCol
    const cells: Cell[] = []
    const months: { col: number; text: string }[] = []
    for (let col = 0; col < weeks; col++) {
      for (let row = 0; row < 7; row++) {
        const day = startCol + col * 7 + row
        if (day < first || day > last) continue
        const count = counts.get(day) ?? 0
        cells.push({ day, count, level: level(count), col, row })
        if (new Date(day * DAY_MS).getUTCDate() === 1 && col <= weeks - 2) {
          const prev = months[months.length - 1]
          if (!prev || col - prev.col >= 3) months.push({ col, text: fmtMonth.format(day * DAY_MS) })
        }
      }
    }
    return { cell, pitch, cells, months, height: HEAD + MONTH_H + 7 * pitch + FOOT, first, last }
  }, [counts, width, levels, fmtMonth, requestedDay])

  const byDay = React.useMemo(() => new Map(layout?.cells.map((c) => [c.day, c])), [layout])

  const visibleLast = layout?.cells[layout.cells.length - 1]?.day ?? 0
  const focusedDay = byDay.has(requestedDay) ? requestedDay : visibleLast
  const target = hovered !== null && byDay.has(hovered) ? hovered : focusedDay
  const targetCell = byDay.get(target)

  const describe = (day: number) => {
    const n = counts.get(day) ?? 0
    return `${n} · ${fmt.format(day * DAY_MS)}`
  }
  const readout = targetCell ? describe(target) : ""
  const totalText = `${total.toLocaleString(locale)} contributions`

  const focusDay = (day: number, moveFocus: boolean) => {
    if (!counts.has(day) && !(layout && day >= layout.first && day <= layout.last)) return
    focusRequest.current = moveFocus
    if (focusedProp === undefined) setInner(toIso(day))
    onFocusChange?.(toIso(day))
  }

  React.useEffect(() => {
    if (!focusRequest.current) return
    focusRequest.current = false
    cellRefs.current.get(focusedDay)?.focus({ preventScroll: true })
  }, [focusedDay])

  const goal = layout && targetCell
    ? { x: cellX(layout, targetCell.col) + layout.cell / 2, y: cellY(layout, targetCell.row) + layout.cell / 2 }
    : null

  const sim = React.useRef({ x: NaN, y: NaN, vx: 0, vy: 0, tx: 0, ty: 0, raf: 0, last: 0 })

  const paint = () => {
    const lens = lensRef.current
    const squash = squashRef.current
    const content = contentRef.current
    if (!lens || !squash || !content) return
    const s = sim.current
    const half = D / 2
    const speed = Math.min(Math.hypot(s.vx, s.vy) / 600, 4)
    const stretch = Math.min(speed * 0.07, 0.22)
    const spread = clamp(dispersion, 0, 1) * 0.1 + speed * 0.02
    const angle = (Math.atan2(s.vy, s.vx) * 180) / Math.PI
    lens.style.transform = `translate(${s.x - half}px, ${s.y - half}px)`
    squash.style.transform = `rotate(${angle}deg) scale(${1 + stretch}, ${1 - stretch * 0.55}) rotate(${-angle}deg)`
    content.style.transform = `translate(${half - s.x}px, ${half - s.y}px)`
    layerRefs.current.forEach((layer, i) => {
      if (!layer) return
      layer.style.transformOrigin = `${s.x}px ${s.y}px`
      layer.style.transform = `scale(${magnification * (1 + (i - 1) * spread)})`
    })
  }
  const paintRef = React.useRef(paint)
  paintRef.current = paint

  const gx = goal?.x ?? NaN
  const gy = goal?.y ?? NaN
  useIsoLayoutEffect(() => {
    const s = sim.current
    if (!Number.isFinite(gx)) return
    s.tx = gx
    s.ty = gy
    const settle = () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.x = s.tx
      s.y = s.ty
      s.vx = 0
      s.vy = 0
      paintRef.current()
    }
    if (!Number.isFinite(s.x) || reducedMotion()) return settle()
    if (!s.raf) {
      const tick = (now: number) => {
        const dt = Math.min((now - s.last) / 1000, 1 / 30)
        s.last = now
        s.vx += (STIFFNESS * (s.tx - s.x) - DAMPING * s.vx) * dt
        s.vy += (STIFFNESS * (s.ty - s.y) - DAMPING * s.vy) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        if (Math.hypot(s.tx - s.x, s.ty - s.y) < 0.05 && Math.hypot(s.vx, s.vy) < 0.5) return settle()
        paintRef.current()
        s.raf = requestAnimationFrame(tick)
      }
      s.last = performance.now()
      s.raf = requestAnimationFrame(tick)
    }
    const watchdog = setTimeout(() => {
      if (s.raf && performance.now() - s.last > 100) settle()
    }, 500)
    return () => clearTimeout(watchdog)
  }, [gx, gy])

  useIsoLayoutEffect(() => paintRef.current(), [magnification, dispersion, layout])
  React.useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!layout) return
    const moves: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }
    let next: number
    if (e.key in moves) next = focusedDay + moves[e.key]
    else if (e.key === "Home") next = layout.first
    else if (e.key === "End") next = layout.last
    else return
    e.preventDefault()
    next = clamp(next, layout.first, layout.last)
    focusDay(next, true)
  }

  const sceneProps: SceneProps | null = layout
    ? { layout, label, readout, total: totalText, fmt }
    : null
  const height = layout?.height ?? HEAD + MONTH_H + 7 * (MIN_CELL + GAP) + FOOT

  return (
    <div
      ref={rootRef}
      data-slot="prism-heatmap"
      className={[
        "relative w-full select-none rounded-xl border",
        "shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.12)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        height,
        borderColor: "var(--color-border, rgba(240, 238, 232, 0.14))",
        ...style,
      }}
      {...props}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          {CHANNELS.map((c) => (
            <filter key={c} id={`${uid}-${c}`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={CHANNEL_MATRIX[c]} />
            </filter>
          ))}
        </defs>
      </svg>

      {sceneProps && layout && (
        <>
          <div className="absolute inset-0 overflow-hidden rounded-xl">
            <Scene {...sceneProps} />
          </div>

          <div
            ref={lensRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
            style={{
              width: D,
              height: D,
              opacity: goal ? 1 : 0,
              scale: pressed ? "1.12" : "1",
              transition: "scale 420ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease",
            }}
          >
            <div
              ref={squashRef}
              className="relative size-full rounded-full shadow-[0_10px_24px_-6px_rgb(0_0_0/0.4),0_2px_4px_rgb(0_0_0/0.18)]"
            >
              <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ isolation: "isolate" }}>
                <div ref={contentRef} className="absolute left-0 top-0" style={{ width, height }}>
                  {CHANNELS.map((c, i) => (
                    <div
                      key={c}
                      ref={(el) => {
                        layerRefs.current[i] = el
                      }}
                      className="absolute inset-0"
                      style={{ filter: `url(#${uid}-${c})`, mixBlendMode: "screen" }}
                    >
                      <Scene {...sceneProps} detail />
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute inset-0 rounded-full" style={HIGHLIGHT} />
            </div>
          </div>

          <div
            role="grid"
            aria-label={label}
            className="absolute inset-0 z-20"
            onKeyDown={onKeyDown}
            onPointerLeave={() => {
              setHovered(null)
              setPressed(false)
            }}
            onPointerDown={() => setPressed(true)}
            onPointerUp={() => setPressed(false)}
            onPointerCancel={() => setPressed(false)}
          >
            {Array.from({ length: 7 }, (_, row) => (
              <div key={row} role="row" className="absolute inset-x-0" style={{ top: cellY(layout, row), height: layout.cell }}>
                {layout.cells
                  .filter((c) => c.row === row)
                  .map((c) => (
                    <div
                      key={c.day}
                      ref={(el) => {
                        if (el) cellRefs.current.set(c.day, el)
                        else cellRefs.current.delete(c.day)
                      }}
                      role="gridcell"
                      tabIndex={c.day === focusedDay ? 0 : -1}
                      aria-selected={c.day === focusedDay}
                      aria-label={`${c.count} contribution${c.count === 1 ? "" : "s"} on ${fmtLong.format(c.day * DAY_MS)}`}
                      onPointerEnter={(e) => e.pointerType !== "touch" && setHovered(c.day)}
                      onClick={() => focusDay(c.day, false)}
                      onFocus={() => c.day !== focusedDay && focusDay(c.day, false)}
                      className="absolute top-0 cursor-pointer rounded-[3px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4d2e]"
                      style={{ left: cellX(layout, c.col), width: layout.cell, height: layout.cell }}
                    />
                  ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default PrismHeatmap
