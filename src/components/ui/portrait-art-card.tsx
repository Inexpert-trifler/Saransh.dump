"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

export interface PortraitArtConfig {
  renderMode: "dither" | "pixel" | "dots" | "cross" | "diamond" | "rings" | "lines" | "diagonal" | "characters"
  bgMode: "none" | "solid" | "photo" | "blur"
  bgBlur: number
  bgOpacity: number
  cellSize: number
  coverage: number
  invert: boolean
  brightness: number
  contrast: number
  edgeEmphasis: number
  density: number
  tint: string
  tintOpacity: number
  saturation: number
  grayscale: number
  animated: boolean
  animStyle: "shimmer" | "wave" | "pulse" | "ripple" | "flicker"
  animSpeed: number
  animIntensity: number
}

// Thumbnail card config: clear photo + subtle shimmer overlay
export const DEFAULT_PORTRAIT_CONFIG: PortraitArtConfig = {
  renderMode: "dither",
  bgMode: "photo",
  bgBlur: 0,
  bgOpacity: 95,
  cellSize: 6,
  coverage: 100,
  invert: false,
  brightness: 0,
  contrast: 122,
  edgeEmphasis: 0,
  density: 45,
  tint: "#3ca6ff",
  tintOpacity: 0,
  saturation: 100,
  grayscale: 0,
  animated: true,
  animStyle: "shimmer",
  animSpeed: 100,
  animIntensity: 60,
}

// Exact 21st.dev "Portrait art" recipe JSON parameters for the enlarged modal
export const EXACT_RECIPE_CONFIG: PortraitArtConfig = {
  renderMode: "dither",
  bgMode: "none",
  bgBlur: 12,
  bgOpacity: 90,
  cellSize: 9,
  coverage: 100,
  invert: false,
  brightness: 0,
  contrast: 158,
  edgeEmphasis: 0,
  density: 20,
  tint: "#3ca6ff",
  tintOpacity: 0,
  saturation: 100,
  grayscale: 0,
  animated: true,
  animStyle: "shimmer",
  animSpeed: 100,
  animIntensity: 60,
}

// 4x4 Bayer ordered dithering threshold matrix (0..15 normalized to 0..1)
const BAYER_4X4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
]

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const cellHash = (gx: number, gy: number) => {
  const n = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

function PortraitCanvas({
  src,
  config,
  width,
  height,
  className,
  observeVisibility = true,
}: {
  src: string
  config: PortraitArtConfig
  width: number
  height: number
  className?: string
  observeVisibility?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    canvas.width = width
    canvas.height = height

    const cell = Math.max(2, Math.round(config.cellSize))
    const cols = Math.ceil(width / cell)
    const rows = Math.ceil(height / cell)

    const sample = document.createElement("canvas")
    sample.width = cols
    sample.height = rows
    const sCtx = sample.getContext("2d", { willReadFrequently: true })
    if (!sCtx) return

    let disposed = false
    let raf = 0
    let visible = true
    let imgData: ImageData | null = null
    let sourceImg: HTMLImageElement | null = null
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

    const getCrop = (img: HTMLImageElement, targetAspect: number) => {
      const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight)
      let sx = 0
      let sy = 0
      let sw = img.naturalWidth
      let sh = img.naturalHeight
      if (srcAspect > targetAspect) {
        sw = img.naturalHeight * targetAspect
        sx = (img.naturalWidth - sw) * 0.5
      } else {
        sh = img.naturalWidth / targetAspect
        sy = Math.max(0, (img.naturalHeight - sh) * 0.14)
      }
      const zoom = 1.04
      const zw = sw / zoom
      const zh = sh / zoom
      sx += (sw - zw) * 0.5
      sy += (sh - zh) * 0.16
      return { sx, sy, sw: zw, sh: zh }
    }

    const prepareSample = (img: HTMLImageElement) => {
      sCtx.clearRect(0, 0, cols, rows)
      const c = getCrop(img, cols / rows)
      sCtx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, cols, rows)
      imgData = sCtx.getImageData(0, 0, cols, rows)
    }

    const drawFrame = (timeSec: number) => {
      if (!imgData || !sourceImg) return
      const data = imgData.data

      ctx.clearRect(0, 0, width, height)

      // 1. Background mode ("none", "photo", or "blur")
      if (config.bgMode === "photo" || config.bgMode === "blur") {
        const c = getCrop(sourceImg, width / height)
        ctx.save()
        ctx.globalAlpha = clamp01(config.bgOpacity / 100)
        ctx.filter = config.bgMode === "blur" ? `blur(${config.bgBlur}px)` : "contrast(1.06)"
        ctx.drawImage(sourceImg, c.sx, c.sy, c.sw, c.sh, 0, 0, width, height)
        ctx.restore()
      }

      const contrastFactor = config.contrast / 100
      const brightnessOffset = config.brightness / 255
      const satFactor = config.saturation / 100
      const grayMix = clamp01(config.grayscale / 100)
      const isOverlay = config.bgMode === "photo" || config.bgMode === "blur"
      const densityBias = isOverlay ? (config.density - 50) / 140 : (config.density - 20) / 140
      const animAmt = config.animated && !reduced ? clamp01(config.animIntensity / 100) : 0
      const speed = (config.animSpeed / 100) * 2.2
      const covLimit = clamp01(config.coverage / 100)

      // 2. Grid traversal & primitive drawing
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const idx = (gy * cols + gx) * 4
          const a = data[idx + 3] / 255
          if (a < 0.08) continue

          const h = cellHash(gx, gy)
          if (covLimit < 1 && h > covLimit) continue

          let r = data[idx] / 255
          let g = data[idx + 1] / 255
          let b = data[idx + 2] / 255

          // Color adjustments: brightness -> contrast -> saturation -> grayscale
          r = clamp01(r + brightnessOffset)
          g = clamp01(g + brightnessOffset)
          b = clamp01(b + brightnessOffset)

          r = clamp01((r - 0.5) * contrastFactor + 0.5)
          g = clamp01((g - 0.5) * contrastFactor + 0.5)
          b = clamp01((b - 0.5) * contrastFactor + 0.5)

          let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
          r = clamp01(lum + (r - lum) * satFactor)
          g = clamp01(lum + (g - lum) * satFactor)
          b = clamp01(lum + (b - lum) * satFactor)

          if (grayMix > 0) {
            r = r + (lum - r) * grayMix
            g = g + (lum - g) * grayMix
            b = b + (lum - b) * grayMix
          }

          if (config.invert) {
            r = 1 - r
            g = 1 - g
            b = 1 - b
            lum = 1 - lum
          }

          let mod = 0
          if (animAmt > 0) {
            if (config.animStyle === "shimmer") {
              mod = Math.sin(timeSec * speed * (1.2 + h * 1.8) + h * 28.0) * 0.14 * animAmt
            } else if (config.animStyle === "wave") {
              mod = Math.sin(gx * 0.22 + gy * 0.14 - timeSec * speed) * 0.16 * animAmt
            } else if (config.animStyle === "pulse") {
              mod = Math.sin(timeSec * speed) * 0.15 * animAmt
            } else if (config.animStyle === "ripple") {
              const dist = Math.hypot(gx - cols * 0.5, gy - rows * 0.4)
              mod = Math.sin(dist * 0.45 - timeSec * speed * 1.6) * 0.16 * animAmt
            } else if (config.animStyle === "flicker") {
              mod = (Math.sin(timeSec * speed * 9.0 + h * 60.0) > 0.35 ? 0.16 : -0.06) * animAmt
            }
          }

          const val = clamp01(lum + densityBias + mod)
          const threshold = BAYER_4X4[(gy % 4) * 4 + (gx % 4)]

          if (config.renderMode === "dither") {
            const px = gx * cell
            const py = gy * cell
            if (isOverlay) {
              ctx.fillStyle = "rgba(12,14,18,0.16)"
              ctx.fillRect(px, py, cell, 1)
              ctx.fillRect(px, py, 1, cell)

              const sparkle = Math.max(0, mod * 6.5)
              const hitsDither = val > threshold * 0.9 + 0.12
              if (!hitsDither && sparkle < 0.35) continue

              const glint = sparkle > 0.45 && lum > 0.22
              const alpha = glint
                ? clamp01(0.18 + sparkle * 0.24)
                : clamp01(0.08 + (val - threshold * 0.6) * 0.18)
              const sz = cell * (glint ? 0.82 : 0.68)
              const ox = px + (cell - sz) * 0.5
              const oy = py + (cell - sz) * 0.5

              ctx.fillStyle = glint
                ? `rgba(255,255,255,${alpha.toFixed(3)})`
                : `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha.toFixed(3)})`
              ctx.fillRect(ox, oy, sz, sz)
            } else {
              // Exact bgMode: "none" Bayer ordered dithering recipe
              if (val <= threshold * 0.92 + 0.04) continue
              const scale = 0.56 + 0.44 * clamp01((val - threshold * 0.45) * 1.25)
              const size = cell * scale
              const ox = px + (cell - size) * 0.5
              const oy = py + (cell - size) * 0.5
              const boost = 1.06 + Math.max(0, mod) * 0.85
              const rr = Math.min(255, Math.round(r * 255 * boost))
              const gg = Math.min(255, Math.round(g * 255 * boost))
              const bb = Math.min(255, Math.round(b * 255 * boost))
              ctx.fillStyle = `rgba(${rr},${gg},${bb},${clamp01(a * (0.82 + 0.18 * val)).toFixed(3)})`
              ctx.fillRect(ox, oy, size, size)
            }
          }
        }
      }

      if (config.tintOpacity > 0) {
        ctx.save()
        ctx.globalAlpha = clamp01(config.tintOpacity / 100)
        ctx.fillStyle = config.tint
        ctx.globalCompositeOperation = "multiply"
        ctx.fillRect(0, 0, width, height)
        ctx.restore()
      }
    }

    const img = new Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    img.src = src
    img.onload = () => {
      if (disposed) return
      sourceImg = img
      prepareSample(img)
      drawFrame(0)
      if (config.animated && !reduced) {
        const t0 = performance.now()
        const loop = (now: number) => {
          if (disposed) return
          if (visible) drawFrame((now - t0) / 1000)
          raf = requestAnimationFrame(loop)
        }
        raf = requestAnimationFrame(loop)
      }
    }

    let io: IntersectionObserver | null = null
    if (observeVisibility) {
      io = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1]?.isIntersecting ?? true
      })
      io.observe(canvas)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [
    src,
    width,
    height,
    observeVisibility,
    config.renderMode,
    config.bgMode,
    config.bgBlur,
    config.bgOpacity,
    config.cellSize,
    config.coverage,
    config.invert,
    config.brightness,
    config.contrast,
    config.density,
    config.tint,
    config.tintOpacity,
    config.saturation,
    config.grayscale,
    config.animated,
    config.animStyle,
    config.animSpeed,
    config.animIntensity,
  ])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />
}

export interface PortraitArtCardProps {
  src: string
  alt?: string
  config?: Partial<PortraitArtConfig>
}

export function PortraitArtCard({ src, alt = "Saransh Yadav portrait art", config }: PortraitArtCardProps) {
  const [open, setOpen] = useState(false)

  const thumbCfg: PortraitArtConfig = { ...DEFAULT_PORTRAIT_CONFIG, ...config }

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        className="fcard fcard-portrait"
        aria-label={`${alt} — click to enlarge`}
        onClick={() => setOpen(true)}
      >
        <span className="fcard-top fcard-portrait-top">
          <span className="caption">Saransh</span>
          <span className="fcard-portrait-dot" aria-hidden="true" />
        </span>
        <PortraitCanvas src={src} config={thumbCfg} width={540} height={720} className="fcard-portrait-canvas" />
        <span className="fcard-bottom fcard-portrait-bottom">
          <b>Portrait Art</b>
          <span className="caption">Click to enlarge ↗</span>
        </span>
      </button>

      {open &&
        createPortal(
          <div
            className="pa-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setOpen(false)}
          >
            <div className="pa-modal-img-wrap" onClick={(e) => e.stopPropagation()}>
              <PortraitCanvas
                src={src}
                config={thumbCfg}
                width={720}
                height={960}
                className="pa-modal-img"
                observeVisibility={false}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default PortraitArtCard
