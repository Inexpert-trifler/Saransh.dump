'use client'

import * as React from 'react'
import Elias from '@/components/ui/elias-author-hero'
import type { EliasProps } from '@/components/ui/elias-author-hero'
import type { HelixProject } from '@/components/ui/helix-ribbon-hero'
import { clamp01, easeInOut, easeSine, HELIX, seg } from '@/components/ui/helix-ribbon-hero'

export interface HeroRibbonStageProps {
  heroProps: EliasProps
  portraitSrc: string
  portraitAlt: string
  portraitWidth: number
  portraitHeight: number
  projects: HelixProject[]
  eyebrow?: string
  scrollHint?: string
  screens?: number
}

const px = (v: number) => `${v.toFixed(2)}px`

const CSS = `
.hrs-root {
  position: relative;
  width: 100%;
  isolation: isolate;
  z-index: 2;
}
.hrs-stage {
  position: sticky;
  top: 0;
  width: 100%;
  height: 100svh;
  overflow: hidden;
}
.hrs-hero-layer {
  position: absolute;
  inset: 0;
  z-index: 1;
}
.hrs-hero-layer .ea-hero {
  height: 100% !important;
  min-height: 100% !important;
}
.hrs-ambient {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  place-items: center;
  padding: 0 clamp(18px, 2.4vw, 36px);
  pointer-events: none;
  opacity: 0;
  will-change: opacity, transform;
}
.hrs-ambient-title {
  margin: 0;
  text-align: center;
  font-family: Anton, Impact, 'Arial Narrow', sans-serif;
  font-size: clamp(54px, 11vw, 152px);
  line-height: 0.88;
  letter-spacing: 0.01em;
  text-transform: uppercase;
  color: rgba(23, 20, 18, 0.11);
  user-select: none;
}
.hrs-eyebrow {
  position: absolute;
  left: clamp(18px, 2.4vw, 36px);
  right: clamp(18px, 2.4vw, 36px);
  top: clamp(18px, 2.4vw, 36px);
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: 'Inter Tight', ui-sans-serif, system-ui, sans-serif;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #171412;
  pointer-events: none;
  opacity: 0;
}
.hrs-eyebrow-dot {
  color: #ff4d2e;
}
.hrs-hint {
  opacity: 0.72;
}
.hrs-view {
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  perspective-origin: 50% 50%;
}
.hrs-scene {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
}
.hrs-port-plane {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  pointer-events: none;
}
.hrs-port-img {
  display: block;
  max-width: none;
  width: auto;
  height: auto;
  user-select: none;
  -webkit-user-drag: none;
  transform-origin: center bottom;
  clip-path: inset(100% 0% 0% 0%);
  will-change: opacity, transform, clip-path;
}
.hrs-port-ink {
  position: absolute;
  inset: 0;
  pointer-events: none;
  filter: url(#ea-ink-duotone);
  --hrs-spot: radial-gradient(
    circle var(--hrs-spot-r, 0px) at var(--hrs-spot-x, -999px) var(--hrs-spot-y, -999px),
    #000 calc(var(--hrs-spot-r, 0px) + 1px),
    transparent calc(var(--hrs-spot-r, 0px) + 2px)
  );
  mask-image: var(--hrs-spot);
  -webkit-mask-image: var(--hrs-spot);
}
.hrs-root[data-revealed='true'] .hrs-port-img {
  animation: hrs-port-reveal 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards;
}
@keyframes hrs-port-reveal {
  from {
    clip-path: inset(100% 0% 0% 0%);
  }
  to {
    clip-path: inset(0% 0% 0% 0%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hrs-port-img {
    clip-path: inset(0% 0% 0% 0%);
  }
  .hrs-root[data-revealed='true'] .hrs-port-img {
    animation: none;
  }
}
.hrs-group,
.hrs-screw {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
}
.hrs-slice {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  background-repeat: no-repeat;
  backface-visibility: hidden;
  border-radius: 2px;
}
`

export function HeroRibbonStage({
  heroProps,
  portraitSrc,
  portraitAlt,
  portraitWidth,
  portraitHeight,
  projects,
  eyebrow = 'The Journey · 2025 → Now',
  scrollHint = 'Scroll to enter',
  screens = 2.4,
}: HeroRibbonStageProps) {
  const rootRef = React.useRef<HTMLElement | null>(null)
  const stageRef = React.useRef<HTMLDivElement | null>(null)
  const heroLayerRef = React.useRef<HTMLDivElement | null>(null)
  const ambientRef = React.useRef<HTMLDivElement | null>(null)
  const eyebrowRef = React.useRef<HTMLDivElement | null>(null)
  const viewRef = React.useRef<HTMLDivElement | null>(null)
  const portPlaneRef = React.useRef<HTMLDivElement | null>(null)
  const portImgRef = React.useRef<HTMLImageElement | null>(null)
  const portInkImgRef = React.useRef<HTMLImageElement | null>(null)
  const groupRef = React.useRef<HTMLDivElement | null>(null)
  const screwRef = React.useRef<HTMLDivElement | null>(null)

  const ribbon = React.useMemo(() => {
    if (!projects.length) return []
    return Array.from({ length: 12 }, (_, i) => projects[i % projects.length]).reverse()
  }, [projects])

  const [splashOpened, setSplashOpened] = React.useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  })

  const handleSplashOpen = React.useCallback(() => {
    setSplashOpened(true)
  }, [])

  // Strip portrait from Elias itself so our single 3D-depth-sorted portrait is the only one
  const cleanHeroProps = React.useMemo<EliasProps>(
    () => ({
      ...heroProps,
      id: 'hero-inner',
      portrait: undefined,
      onSplashOpen: handleSplashOpen,
    }),
    [heroProps, handleSplashOpen],
  )

  React.useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    const heroLayer = heroLayerRef.current
    const ambient = ambientRef.current
    const eyebrowEl = eyebrowRef.current
    const view = viewRef.current
    const portPlane = portPlaneRef.current
    const portImg = portImgRef.current
    const portInkImg = portInkImgRef.current
    const group = groupRef.current
    const screw = screwRef.current
    if (!root || !stage || !heroLayer || !ambient || !eyebrowEl || !view || !portPlane || !portImg || !portInkImg || !group || !screw) {
      return
    }

    const slices = Array.from(screw.children) as HTMLDivElement[]
    const n = ribbon.length
    const S = HELIX.slices
    const aspect = portraitWidth / Math.max(1, portraitHeight)
    const shade = new Float32Array(slices.length).fill(-1)

    const L = { W: 0, H: 0, R: 0, cw: 0, ch: 0, pitch: 0, dTheta: 0, persp: 0, portH: 0, portW: 0 }

    const layout = () => {
      const W = stage.clientWidth
      const H = stage.clientHeight
      if (!W || !H) return
      L.W = W
      L.H = H

      const U = Math.max(Math.min(W, H * 1.6), H * 0.62)
      L.cw = U * 0.37
      L.ch = L.cw / 1.5
      L.dTheta = (Math.PI * 2) / HELIX.perTurn
      L.R = L.cw / L.dTheta
      L.pitch = L.ch * HELIX.pitch
      L.persp = U * 1.1
      view.style.perspective = px(L.persp)

      // Size portrait plane at z = -L.R so perspective renders it at exact natural visual height (~75% vh),
      // while also fitting comfortably within narrow mobile viewports
      const invScale = (L.persp + L.R) / L.persp
      invScaleRef.value = invScale
      const maxHByHeight = Math.min(H * 0.78, Math.max(480, H * 0.75))
      const maxHByWidth = (W * 0.92) / aspect
      const targetVisualH = Math.min(maxHByHeight, maxHByWidth)
      L.portH = targetVisualH * invScale
      L.portW = L.portH * aspect

      const sw = 2 * L.R * Math.sin(L.dTheta / S / 2)
      const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2)
      const skew = (Math.atan2(dy, sw) * 180) / Math.PI

      for (let k = 0; k < slices.length; k++) {
        const back = k % 2
        const i = Math.floor(k / (2 * S))
        const j = Math.floor(k / 2) % S
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S)
        const y = -(L.pitch * a) / (Math.PI * 2)
        const el = slices[k]
        el.style.width = px(sw + 2)
        el.style.height = px(L.ch)
        el.style.backgroundSize = `${px(sw * S)} ${px(L.ch)}`
        el.style.backgroundPosition = `${px(1 - (back ? S - 1 - j : j) * sw)} 0px`
        el.style.transform =
          `rotateY(${((a * 180) / Math.PI).toFixed(3)}deg) translate3d(${px(-sw / 2 - 1)},${px(y - L.ch / 2 + dy / 2)},${px(L.R)}) skewY(${(-skew).toFixed(3)}deg)` +
          (back ? ` translateX(${px(sw + 2)}) rotateY(180deg)` : '')
      }

      draw(true)
    }

    let cur = 0
    let goal = 0
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false

    // Spotlight state on the center portrait (tracks pointer in portrait-local coordinates)
    const spot = { x: -999, y: -999, tx: -999, ty: -999, r: 0, tr: 0, open: false }
    const invScaleRef = { value: 1 }

    const draw = (force?: boolean) => {
      const p = cur
      const { H, R, portH, portW, persp } = L
      if (!H) return

      // 1. Elias Hero text / nav / socials fade & drift away cleanly as scrolling starts
      const heroOut = easeInOut(seg(p, 0.0, 0.22))
      if (heroOut <= 0.001) {
        heroLayer.style.opacity = '1'
        heroLayer.style.transform = ''
        heroLayer.style.pointerEvents = 'auto'
        heroLayer.style.visibility = 'visible'
      } else {
        heroLayer.style.opacity = String(1 - heroOut)
        heroLayer.style.transform = `translate3d(0, ${px(-heroOut * 64)}, 0) scale(${(1 - heroOut * 0.04).toFixed(4)})`
        heroLayer.style.pointerEvents = heroOut < 0.35 ? 'auto' : 'none'
        heroLayer.style.visibility = heroOut >= 0.999 ? 'hidden' : 'visible'
      }

      // 2. Ambient "THE JOURNEY · 2025 → NOW" background fades in as hero clears, then out at end
      const ambIn = easeInOut(seg(p, 0.06, 0.24))
      const ambOut = 1 - easeInOut(seg(p, 0.84, 0.98))
      const ambOp = ambIn * ambOut
      ambient.style.opacity = String(reduced ? 0 : ambOp)
      ambient.style.transform = `scale(${(0.95 + seg(p, 0, 1) * 0.13).toFixed(3)})`

      // 3. Top eyebrow during the ribbon transition
      const eyeOp = easeInOut(seg(p, 0.14, 0.28)) * (1 - easeInOut(seg(p, 0.8, 0.95)))
      eyebrowEl.style.opacity = String(eyeOp)

      // 4. Portrait stays dead-center at z = -R (inside the 3D helix axis!)
      // Anchored flush to the bottom edge at p = 0, lifts subtly while surrounded, then fades out cleanly after ribbon ends
      const bottomY = (H / 2) * ((persp + R) / persp)
      const portTopY = bottomY - portH
      const portExit = easeInOut(seg(p, 0.78, 0.95))
      portPlane.style.transform = `translate3d(${px(-portW / 2)}, ${px(portTopY)}, ${px(-R)})`
      portImg.style.width = px(portW)
      portImg.style.height = px(portH)
      portImg.style.opacity = String(1 - portExit)
      portImg.style.transform = `scale(${(1 - portExit * 0.06).toFixed(4)})`
      portInkImg.style.width = px(portW)
      portInkImg.style.height = px(portH)
      portInkImg.style.opacity = String(1 - portExit)
      portInkImg.style.transform = `scale(${(1 - portExit * 0.06).toFixed(4)})`
      if (p > 0.04) {
        spot.tr = 0
        spot.open = false
      }
      portInkImg.style.setProperty('--hrs-spot-x', px(spot.x))
      portInkImg.style.setProperty('--hrs-spot-y', px(spot.y))
      portInkImg.style.setProperty('--hrs-spot-r', px(spot.r))
      portPlane.style.visibility = portExit >= 0.999 ? 'hidden' : 'visible'

      // 5. 3D Helix Ribbon rises and wraps 360° around the center portrait axis (x = 0, z = -R)
      const t = seg(p, 0.06, 0.84)
      if (reduced || t <= 0 || t >= 1) {
        group.style.visibility = 'hidden'
      } else {
        group.style.visibility = 'visible'
        const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2)
        const reach = H / 2 + span / 2 + L.ch * 1.55
        const riseProgress = easeSine(t) * 0.35 + t * 0.65
        const rise = reach - riseProgress * 2 * reach
        const phi = -0.95 * Math.PI + t * 2.55 * Math.PI
        const screwY = -(L.pitch * phi) / (Math.PI * 2)
        const centre = -(span / 2) + screwY

        group.style.transform =
          `translate3d(0px, ${px(rise - centre)}, ${px(-R)}) rotateZ(${HELIX.tiltZ}deg) rotateX(${HELIX.tiltX}deg)`
        screw.style.transform =
          `rotateY(${((phi * 180) / Math.PI).toFixed(3)}deg) translateY(${px(screwY)})`

        for (let k = 0; k < slices.length; k++) {
          const i = Math.floor(k / (2 * S))
          const j = Math.floor(k / 2) % S
          const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi
          const c = k % 2 ? -Math.cos(a) : Math.cos(a)
          if (c < -0.05) continue
          const b = 0.66 + 0.34 * Math.max(0, c)
          if (force || Math.abs(b - shade[k]) > 0.015) {
            shade[k] = b
            slices[k].style.filter = `brightness(${b.toFixed(3)})`
          }
        }
      }
    }

    const getTarget = () => {
      const r = root.getBoundingClientRect()
      const run = r.height - stage.offsetHeight
      return run > 0 ? clamp01(-r.top / run) : 0
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || reduced || cur > 0.04) return
      const rect = portImg.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const lx = (e.clientX - rect.left) * (L.portW / rect.width)
      const ly = (e.clientY - rect.top) * (L.portH / rect.height)
      if (!spot.open) {
        spot.open = true
        if (spot.r < 1) {
          spot.x = lx
          spot.y = ly
        }
      }
      spot.tx = lx
      spot.ty = ly
      spot.tr = 145 * invScaleRef.value
    }
    const onPointerLeave = () => {
      spot.open = false
      spot.tr = 0
    }
    stage.addEventListener('pointermove', onPointerMove, { passive: true })
    stage.addEventListener('pointerleave', onPointerLeave)

    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      goal = getTarget()
      if (reduced) {
        cur = goal
      } else {
        const k = 1 - Math.exp(-dt / 95)
        cur += (goal - cur) * k
        if (Math.abs(goal - cur) < 0.0001) cur = goal
        const sk = 1 - Math.exp(-dt / 60)
        spot.x += (spot.tx - spot.x) * sk
        spot.y += (spot.ty - spot.y) * sk
        spot.r += (spot.tr - spot.r) * sk
        if (Math.abs(spot.tr - spot.r) < 0.25) spot.r = spot.tr
      }
      draw()
      raf = visible ? requestAnimationFrame(tick) : 0
    }

    let visible = true
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(root)

    const ro = new ResizeObserver(() => layout())
    ro.observe(stage)
    layout()
    cur = getTarget()
    draw(true)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      stage.removeEventListener('pointermove', onPointerMove)
      stage.removeEventListener('pointerleave', onPointerLeave)
      ro.disconnect()
      io.disconnect()
    }
  }, [portraitWidth, portraitHeight, ribbon.length])

  return (
    <section
      id="top"
      ref={rootRef}
      data-revealed={splashOpened ? 'true' : 'false'}
      className="hrs-root"
      style={{ height: `calc(100svh * ${screens + 1})` }}
      aria-label="Hero to Journey transition"
    >
      <style>{CSS}</style>
      <div ref={stageRef} className="hrs-stage">
        {/* Layer 1: Elias Hero (navbar, SARANSH YADAV, ink splash, socials) */}
        <div ref={heroLayerRef} className="hrs-hero-layer">
          <Elias {...cleanHeroProps} />
        </div>

        {/* Layer 2: Ambient "THE JOURNEY · 2025 → NOW" background */}
        <div ref={ambientRef} className="hrs-ambient" aria-hidden="true">
          <h2 className="hrs-ambient-title">{eyebrow}</h2>
        </div>

        {/* Layer 3: True 3D preserve-3d scene containing BOTH portrait & helix ribbon */}
        <div ref={viewRef} className="hrs-view" aria-hidden="true">
          <div className="hrs-scene">
            <div ref={portPlaneRef} className="hrs-port-plane">
              <img
                ref={portImgRef}
                src={portraitSrc}
                alt={portraitAlt}
                width={portraitWidth}
                height={portraitHeight}
                className="hrs-port-img"
                draggable={false}
              />
              <img
                ref={portInkImgRef}
                src={portraitSrc}
                alt=""
                width={portraitWidth}
                height={portraitHeight}
                className="hrs-port-img hrs-port-ink"
                draggable={false}
              />
            </div>

            <div ref={groupRef} className="hrs-group" style={{ visibility: 'hidden' }}>
              <div ref={screwRef} className="hrs-screw">
                {ribbon.flatMap((pr, i) =>
                  Array.from({ length: HELIX.slices * 2 }, (_, j) => (
                    <div
                      key={`${i}-${j}`}
                      className="hrs-slice"
                      style={{ backgroundImage: `url(${JSON.stringify(pr.src)})` }}
                    />
                  )),
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Layer 4: Eyebrow bar during ribbon transition */}
        <div ref={eyebrowRef} className="hrs-eyebrow" aria-hidden="true">
          <span>
            <span className="hrs-eyebrow-dot">●</span>&nbsp;&nbsp;{eyebrow}
          </span>
          <span className="hrs-hint">{scrollHint}</span>
        </div>
      </div>
    </section>
  )
}
