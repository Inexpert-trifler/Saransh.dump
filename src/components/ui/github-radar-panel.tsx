import * as React from 'react'

const GH_USER = 'Inexpert-trifler'
const GH_CACHE = 'gh-contrib-all-v2'
const GH_URL = `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(GH_USER)}?y=all`
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const ease = (t: number) => 1 - Math.pow(1 - t, 3)

type DayItem = { date: string; count: number }

function monthlySeries(days: DayItem[], year: string): number[] {
  const buckets = Array(12).fill(0)
  for (const d of days) {
    if (!d.date?.startsWith(year)) continue
    const m = Number(d.date.slice(5, 7)) - 1
    if (m >= 0 && m < 12) buckets[m] += Number(d.count) || 0
  }
  return buckets
}

function norm(v: number[]) {
  const lo = Math.min(...v)
  const hi = Math.max(...v)
  if (hi === lo) return v.map(() => 0.45)
  return v.map((x) => 0.34 + ((x - lo) / (hi - lo)) * 0.66)
}

function fitFourier(v: number[]) {
  const N = v.length
  const K = Math.min(5, Math.floor(N / 2))
  const co: [number, number][] = []
  for (let k = 0; k <= K; k++) {
    let a = 0
    let b = 0
    v.forEach((x, i) => {
      const th = (i / N) * Math.PI * 2
      a += x * Math.cos(k * th)
      b += x * Math.sin(k * th)
    })
    co.push([(a * (k ? 2 : 1)) / N, (b * (k ? 2 : 1)) / N])
  }
  return (th: number) =>
    co.reduce((r, [a, b], k) => r + a * Math.cos(k * th) + b * Math.sin(k * th), 0)
}

export function GitHubRadarPanel() {
  const [days, setDays] = React.useState<DayItem[]>(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(GH_CACHE) || 'null')
      if (Array.isArray(cached?.raw?.contributions)) return cached.raw.contributions
    } catch { /* ignore */ }
    return []
  })
  const [years, setYears] = React.useState<string[]>(['2026', '2025'])
  const [yearIdx, setYearIdx] = React.useState(0)
  const [prCount, setPrCount] = React.useState<number | null>(null)
  const [issueCount, setIssueCount] = React.useState<number | null>(null)
  const [hover, setHover] = React.useState<number | null>(null)

  const boxRef = React.useRef<HTMLDivElement | null>(null)
  const pathRef = React.useRef<SVGPathElement | null>(null)
  const curRef = React.useRef<number[] | null>(null)
  const [size, setSize] = React.useState(300)

  React.useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width)
      if (w > 0) setSize(Math.min(w, 380))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  React.useEffect(() => {
    let active = true
    if (!days.length) {
      fetch(GH_URL)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (!active || !Array.isArray(json?.contributions)) return
          setDays(json.contributions)
          const ys = Object.keys(json.total || {})
            .filter((y) => /^\d{4}$/.test(y))
            .sort((a, b) => Number(b) - Number(a))
          if (ys.length) setYears(ys)
        })
        .catch(() => {})
    }
    fetch(`https://api.github.com/search/issues?q=author:${GH_USER}+type:pr`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (active && typeof j?.total_count === 'number') setPrCount(j.total_count) })
      .catch(() => {})
    fetch(`https://api.github.com/search/issues?q=author:${GH_USER}+type:issue`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (active && typeof j?.total_count === 'number') setIssueCount(j.total_count) })
      .catch(() => {})
    return () => { active = false }
  }, [days.length])

  const activeYear = years[yearIdx] ?? '2026'
  const values = React.useMemo(() => monthlySeries(days, activeYear), [days, activeYear])

  const S = size
  const C = S / 2
  const R = S / 2 - 30
  const N = 12
  const ang = (i: number) => -Math.PI / 2 + (i / N) * Math.PI * 2
  const at = (f: (t: number) => number, th: number): [number, number] => {
    const v = Math.max(0.06, f(th))
    const a = -Math.PI / 2 + th
    return [C + Math.cos(a) * (R * 0.22 + v * R * 0.78), C + Math.sin(a) * (R * 0.22 + v * R * 0.78)]
  }
  const makePath = (vals: number[]) => {
    const f = fitFourier(norm(vals))
    let d = ''
    for (let j = 0; j <= 180; j++) {
      const p = at(f, (j / 180) * Math.PI * 2)
      d += `${j ? 'L' : 'M'}${p[0].toFixed(2)},${p[1].toFixed(2)}`
    }
    return d + 'Z'
  }
  const point = (vals: number[], i: number) => at(fitFourier(norm(vals)), (i / N) * Math.PI * 2)

  React.useEffect(() => {
    if (!S) return
    const from = curRef.current ?? values.map(() => 0)
    const to = values
    const t0 = performance.now()
    let raf = 0
    const step = (now: number) => {
      const t = ease(Math.min(1, (now - t0) / 850))
      const blended = from.map((v, i) => v + (to[i] - v) * t)
      curRef.current = blended
      pathRef.current?.setAttribute('d', makePath(blended))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, S])

  const peakIdx = values.reduce((best, v, i) => (v > values[best] ? i : best), 0)
  const peakVal = values[peakIdx] ?? 0
  const activeMonths = values.filter((v) => v > 0).length
  const hp = hover !== null ? point(values, hover) : null

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const x = e.clientX - r.left - C
    const y = e.clientY - r.top - C
    if (Math.hypot(x, y) < R * 0.2) { setHover(null); return }
    let a = Math.atan2(y, x) + Math.PI / 2
    if (a < 0) a += Math.PI * 2
    setHover(Math.round((a / (Math.PI * 2)) * N) % N)
  }

  return (
    <div style={{ width: '100%', height: '100%', color: '#f0eee8', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
      <div
        className="flex items-center justify-between gap-3"
        style={{ paddingBottom: '12px' }}
      >
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em]">
          Monthly Rhythm
        </span>
        <div
          role="tablist"
          aria-label="Radar year"
          className="inline-flex items-center rounded-full"
          style={{ padding: '2px', border: '1px solid rgba(240, 238, 232, 0.14)', background: 'rgba(240, 238, 232, 0.04)' }}
        >
          {years.slice(0, 2).map((y, i) => {
            const active = i === yearIdx
            return (
              <button
                key={y}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setYearIdx(i)}
                className="rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.06em] transition-colors"
                style={{
                  padding: '4px 10px',
                  background: active ? '#ff4d2e' : 'transparent',
                  color: active ? '#fff' : '#9399a8',
                  cursor: 'pointer',
                  border: 0,
                }}
              >
                {y}
              </button>
            )
          })}
        </div>
      </div>

      <div ref={boxRef} className="relative mx-auto w-full" style={{ maxWidth: '380px', height: S }}>
        <svg width={S} height={S} className="mx-auto block" role="img" aria-label={`Monthly GitHub activity radar for ${activeYear}`}>
          {[0.33, 0.66, 1].map((k) => (
            <circle key={k} cx={C} cy={C} r={R * k} fill="none" stroke="rgba(240,238,232,0.12)" strokeWidth={1} />
          ))}
          {MONTHS.map((m, i) => (
            <g key={m}>
              <line
                x1={C + Math.cos(ang(i)) * R * 0.22}
                y1={C + Math.sin(ang(i)) * R * 0.22}
                x2={C + Math.cos(ang(i)) * R}
                y2={C + Math.sin(ang(i)) * R}
                stroke="rgba(240,238,232,0.1)"
                strokeWidth={1}
              />
              <text
                x={C + Math.cos(ang(i)) * (R + 17)}
                y={C + Math.sin(ang(i)) * (R + 17)}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={10}
                fill={hover === i ? '#ff8266' : '#9399a8'}
                style={{ fontFamily: 'var(--mono)' }}
              >
                {m}
              </text>
            </g>
          ))}
          <path ref={pathRef} fill="rgba(255,77,46,0.08)" stroke="#ff4d2e" strokeWidth={2.4} strokeLinejoin="round" />
          <circle cx={C} cy={C} r={R * 0.22} fill="#0c0e12" stroke="rgba(240,238,232,0.16)" strokeWidth={1} />
          <text
            x={C}
            y={C - 3}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={12}
            fontWeight={700}
            fill="#f0eee8"
            style={{ fontFamily: 'var(--mono)' }}
          >
            {hover !== null ? values[hover] : peakVal}
          </text>
          <text
            x={C}
            y={C + 11}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8}
            fill="#9399a8"
            style={{ fontFamily: 'var(--mono)', textTransform: 'uppercase' }}
          >
            {hover !== null ? MONTHS[hover] : 'PEAK'}
          </text>
          {hp && <circle cx={hp[0]} cy={hp[1]} r={4.5} fill="#ff4d2e" stroke="#0c0e12" strokeWidth={2} />}
          <rect width={S} height={S} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
      </div>

      <dl
        className="grid grid-cols-3 gap-2 text-center"
        style={{ paddingTop: '12px' }}
      >
        <div>
          <dd className="font-mono text-[15px] font-bold tabular-nums" style={{ color: '#f0eee8' }}>
            {MONTHS[peakIdx]}
          </dd>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.08em]" style={{ color: '#9399a8', marginTop: '3px' }}>
            Peak month
          </dt>
        </div>
        <div>
          <dd className="font-mono text-[15px] font-bold tabular-nums" style={{ color: '#f0eee8' }}>
            {prCount !== null ? prCount : `${activeMonths}/12`}
          </dd>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.08em]" style={{ color: '#9399a8', marginTop: '3px' }}>
            {prCount !== null ? 'Pull requests' : 'Active months'}
          </dt>
        </div>
        <div>
          <dd className="font-mono text-[15px] font-bold tabular-nums" style={{ color: '#f0eee8' }}>
            {issueCount !== null ? issueCount : activeYear}
          </dd>
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.08em]" style={{ color: '#9399a8', marginTop: '3px' }}>
            {issueCount !== null ? 'Issues' : 'Year'}
          </dt>
        </div>
      </dl>
    </div>
  )
}
