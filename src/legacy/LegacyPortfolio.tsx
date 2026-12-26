import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import './styles.css'
import sectionsHtml from './sections.html?raw'
import { initLegacyPortfolio } from './script.js'
import { OrbitHero } from '@/components/ui/orbit-cards-hero'
import { CommitBonsaiPanel } from '@/components/ui/commit-bonsai-panel'
import { GitHubRadarPanel } from '@/components/ui/github-radar-panel'
import KilnWordmarkFooter from '@/components/ui/kiln-wordmark-footer'
import { PortraitArtCard } from '@/components/ui/portrait-art-card'

export function LegacyPortfolio() {
  const [orbitSlot, setOrbitSlot] = useState<HTMLElement | null>(null)
  const [bonsaiSlot, setBonsaiSlot] = useState<HTMLElement | null>(null)
  const [radarSlot, setRadarSlot] = useState<HTMLElement | null>(null)
  const [portraitCardSlot, setPortraitCardSlot] = useState<HTMLElement | null>(null)
  const [footerSlot, setFooterSlot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setOrbitSlot(document.getElementById('orbit-slot'))
    setBonsaiSlot(document.getElementById('bonsai-slot'))
    setRadarSlot(document.getElementById('radar-slot'))
    setPortraitCardSlot(document.getElementById('portrait-card-slot'))
    setFooterSlot(document.getElementById('footer-slot'))
    const id = requestAnimationFrame(() => initLegacyPortfolio())
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <>
      <div
        className="legacy-portfolio"
        dangerouslySetInnerHTML={{ __html: sectionsHtml }}
      />
      {orbitSlot && createPortal(<OrbitHero portrait="/orbit-saransh.png" portraitAlt="Saransh Yadav" />, orbitSlot)}
      {bonsaiSlot && createPortal(<CommitBonsaiPanel />, bonsaiSlot)}
      {radarSlot && createPortal(<GitHubRadarPanel />, radarSlot)}
      {portraitCardSlot && createPortal(<PortraitArtCard src="/saransh-card.jpg?v=2" alt="Saransh Yadav portrait art" />, portraitCardSlot)}
      {footerSlot &&
        createPortal(
          <KilnWordmarkFooter
            brand="Saransh Yadav"
            wordmark="saransh"
            motto={["Always building", "the next thing."]}
            address={["B.Tech CSE · Year 02", "↳ Bengaluru, India", "Open to internships · 2026"]}
            navigationTitle="Navigation"
            navigation={[
              [{ label: "Home", href: "#top" }, { label: "Journey", href: "#journey" }],
              [{ label: "Work", href: "#work" }, { label: "Practice", href: "#practice" }],
              [{ label: "Stack", href: "#stack" }, { label: "Internships", href: "#hire" }],
            ]}
            followTitle="Connect"
            socials={[
              [{ label: "GitHub", href: "https://github.com/Inexpert-trifler" }, { label: "LinkedIn", href: "https://www.linkedin.com/in/saransh-yadav-b72643336/" }],
              [{ label: "Instagram", href: "https://www.instagram.com/saranshh.yadav/" }, { label: "Email", href: "mailto:saranshh.yadav@gmail.com" }],
            ]}
            year={2026}
            registry="Building web apps, AI workflows & FitSura — Bengaluru"
            legal={[
              { label: "GitHub", href: "https://github.com/Inexpert-trifler" },
              { label: "Top", href: "#top" },
            ]}
            surface="#ff4d2e"
            deep="#d9381e"
            ink="#171412"
            paper="#f6f4f0"
            weight={1.05}
            defaultTile={0}
          />,
          footerSlot,
        )}
    </>
  )
}
