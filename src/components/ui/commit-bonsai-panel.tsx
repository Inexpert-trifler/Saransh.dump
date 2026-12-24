import * as React from 'react'
import { CommitBonsai, type Contribution, type Season } from '@/components/ui/commit-bonsai'

const GH_USER = 'Inexpert-trifler'
const GH_CACHE = 'gh-contrib-all-v2'
const GH_URL = `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(GH_USER)}?y=all`

export function CommitBonsaiPanel() {
  const [season, setSeason] = React.useState<Season>('autumn')
  const [contributions, setContributions] = React.useState<Contribution[]>(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(GH_CACHE) || 'null')
      if (Array.isArray(cached?.raw?.contributions)) {
        return cached.raw.contributions.map((d: { date: string; count: number }) => ({
          date: d.date,
          count: Number(d.count) || 0,
        }))
      }
    } catch { /* ignore */ }
    return []
  })

  React.useEffect(() => {
    if (contributions.length) return
    let active = true
    fetch(GH_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !Array.isArray(json?.contributions)) return
        setContributions(
          json.contributions.map((d: { date: string; count: number }) => ({
            date: d.date,
            count: Number(d.count) || 0,
          })),
        )
      })
      .catch(() => {})
    return () => { active = false }
  }, [contributions.length])

  return (
    <CommitBonsai
      contributions={contributions}
      seed={GH_USER}
      weeks={52}
      season={season}
      onSeasonChange={setSeason}
      label="Commit Bonsai"
    />
  )
}
