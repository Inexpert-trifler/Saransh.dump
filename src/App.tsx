import { useEffect, useState } from 'react'
import type { EliasProps } from '@/components/ui/elias-author-hero'
import { GlyphBackground } from '@/components/ui/backgrounds-glyph'
import { HeroRibbonStage } from '@/components/ui/hero-ribbon-stage'
import { ABOUT_HELIX_CARDS } from '@/components/ui/about-helix-cards'
import { LegacyPortfolio } from '@/legacy/LegacyPortfolio'

type SurfaceTheme = 'paper' | 'olive' | 'night'

const GLYPH_THEME: Record<
  SurfaceTheme,
  { bg: string; glow: string; shape: string; rest: number; haze: number; hoverInk: number }
> = {
  paper: { bg: '#f6f4f0', glow: '#171412', shape: '#ff4d2e', rest: 0.04, haze: 0.2, hoverInk: 0.5 },
  olive: { bg: '#1a1d24', glow: '#f0eee8', shape: '#ff4d2e', rest: 0.035, haze: 0.22, hoverInk: 0.52 },
  night: { bg: '#0c0e12', glow: '#f0eee8', shape: '#ff4d2e', rest: 0.035, haze: 0.22, hoverInk: 0.52 },
}

const HERO_PROPS: EliasProps = {
  brand: { name: 'Saransh.', href: '#top' },
  navLinks: {
    left: [
      { label: 'Home', href: '#top', active: true },
      { label: 'Journey', href: '#journey' },
    ],
    right: [
      { label: 'Work', href: '#work' },
      { label: 'Practice', href: '#practice' },
    ],
  },
  navCta: { label: 'Contact', href: '#contact' },
  navStatus: { label: 'Open to internships', detail: '2026' },
  name: { first: 'Saransh', last: 'Yadav' },
  intro: {
    roles: [],
    headline: [],
    description: '',
  },
  portrait: {
    src: '/saransh.png?v=2',
    alt: 'Saransh Yadav',
    width: 2000,
    height: 1660,
  },
  books: [],
  letter: undefined,
  socialLinks: [],
}

export default function App() {
  const [surface, setSurface] = useState<SurfaceTheme>('paper')

  useEffect(() => {
    const onTheme = (event: Event) => {
      const next = (event as CustomEvent<string>).detail
      if (next === 'paper' || next === 'olive' || next === 'night') {
        setSurface(next)
      }
    }
    window.addEventListener('portfolio-theme', onTheme)
    return () => window.removeEventListener('portfolio-theme', onTheme)
  }, [])

  const theme = GLYPH_THEME[surface]

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-colors duration-700 ease-out"
        style={{ backgroundColor: theme.bg }}
      >
        <GlyphBackground
          globalPointer
          glowColor={theme.glow}
          shapeColor={theme.shape}
          fontSize={11}
          rest={theme.rest}
          haze={theme.haze}
          hoverInk={theme.hoverInk}
          className="absolute inset-0"
        />
      </div>
      <HeroRibbonStage
        heroProps={HERO_PROPS}
        portraitSrc="/saransh.png?v=2"
        portraitAlt="Saransh Yadav"
        portraitWidth={2000}
        portraitHeight={1660}
        projects={ABOUT_HELIX_CARDS}
        eyebrow="The Journey · 2025 → Now"
        scrollHint="Scroll to enter"
        screens={2.4}
      />
      <LegacyPortfolio />
    </>
  )
}
