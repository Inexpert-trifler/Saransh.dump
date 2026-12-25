"use client"

import * as React from "react"

/**
 * InkRevealOverlay — synchronized bottom-to-top organic ink wave reveal.
 * All 3 cards sit stationary at full opacity behind the wave; scrolling rolls
 * the fbm ink wave + droplets UP from bottom to top, revealing the cards from
 * behind via a synchronized SVG <mask> while keeping the live GlyphBackground
 * and section heading 100% visible at all times.
 */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uResolution;
uniform float uProgress;
uniform float uFeather;
uniform float uGrain;
uniform vec3 uInk;
uniform vec3 uAccent;

uint hashU(uvec2 p) {
  uint n = p.x * 1664525u ^ (p.y * 22695477u + 12345u);
  n ^= n >> 15u; n *= 2246822519u;
  n ^= n >> 13u; n *= 3266489917u;
  n ^= n >> 16u;
  return n;
}
float hash2(vec2 p) {
  ivec2 ip = ivec2(floor(p)) + 32768;
  return float(hashU(uvec2(ip))) / 4294967295.0;
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash2(i);
  float b = hash2(i + vec2(1.0, 0.0));
  float c = hash2(i + vec2(0.0, 1.0));
  float d = hash2(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p * 2.02 + 9.3;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  // Organic wave height matching the SVG mask's displacement wave
  float wave = (fbm(vec2(uv.x * aspect * 2.8, uProgress * 1.4)) - 0.5) * 0.22
             + (vnoise(vec2(uv.x * aspect * 18.0, uv.y * 12.0)) - 0.5) * 0.055;

  float front = mix(-0.26, 1.26, uProgress);
  float dist = (uv.y + wave) - front;

  // Narrow wet-ink rim & trailing droplet mist directly along the rising edge
  float w = max(uFeather, 0.015);
  float band = exp(-pow(dist / w, 2.0));
  float fine = exp(-pow(dist / (w * 0.35), 2.0));
  float drop = smoothstep(0.62, 0.9, vnoise(vec2(uv.x * aspect * 22.0, (uv.y - front) * 14.0)))
             * exp(-pow((dist - w * 0.5) / (w * 1.4), 2.0));

  float activeFade = smoothstep(0.02, 0.08, uProgress) * (1.0 - smoothstep(0.92, 1.0, uProgress));
  float alpha = clamp((band * 0.72 + fine * 0.28 + drop * 0.55) * activeFade, 0.0, 0.92);

  // Softly fade horizontally at outer padding edges so no sharp box shows
  float vx = smoothstep(0.0, 0.035, uv.x) * smoothstep(0.0, 0.035, 1.0 - uv.x);
  alpha *= vx;

  vec3 col = mix(uInk, uAccent, smoothstep(0.55, 1.0, fine) * 0.38);
  col += (hash2(uv * uResolution * 0.5) - 0.5) * uGrain * 0.08;

  fragColor = vec4(col * alpha, alpha);
}`

export function InkRevealOverlay() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const rectRef = React.useRef<SVGRectElement | null>(null)
  const svgRef = React.useRef<SVGSVGElement | null>(null)
  const maskRef = React.useRef<SVGMaskElement | null>(null)
  const filterRef = React.useRef<SVGFilterElement | null>(null)
  const [hidden, setHidden] = React.useState(false)

  React.useEffect(() => {
    const canvas = canvasRef.current
    const rectEl = rectRef.current
    const maskEl = maskRef.current
    const filterEl = filterRef.current
    if (!canvas || !rectEl || !maskEl || !filterEl) return

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const cardsLayer = document.querySelector<HTMLElement>(".beyond-cards-layer")
    if (reduced) {
      setHidden(true)
      if (cardsLayer) {
        cardsLayer.style.maskImage = "none"
        cardsLayer.style.webkitMaskImage = "none"
      }
      return
    }

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    })
    let prog: WebGLProgram | null = null
    let vao: WebGLVertexArrayObject | null = null
    let buf: WebGLBuffer | null = null
    let uRes: WebGLUniformLocation | null = null
    let uProg: WebGLUniformLocation | null = null
    let uFeath: WebGLUniformLocation | null = null
    let uGrain: WebGLUniformLocation | null = null
    let uInk: WebGLUniformLocation | null = null
    let uAccent: WebGLUniformLocation | null = null

    if (gl) {
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)!
        gl.shaderSource(sh, src)
        gl.compileShader(sh)
        return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null
      }
      const vs = compile(gl.VERTEX_SHADER, VERT)
      const fs = compile(gl.FRAGMENT_SHADER, FRAG)
      if (vs && fs) {
        prog = gl.createProgram()!
        gl.attachShader(prog, vs)
        gl.attachShader(prog, fs)
        gl.linkProgram(prog)
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog)
          vao = gl.createVertexArray()
          gl.bindVertexArray(vao)
          buf = gl.createBuffer()
          gl.bindBuffer(gl.ARRAY_BUFFER, buf)
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
          const aPos = gl.getAttribLocation(prog, "aPos")
          gl.enableVertexAttribArray(aPos)
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
          uRes = gl.getUniformLocation(prog, "uResolution")
          uProg = gl.getUniformLocation(prog, "uProgress")
          uFeath = gl.getUniformLocation(prog, "uFeather")
          uGrain = gl.getUniformLocation(prog, "uGrain")
          uInk = gl.getUniformLocation(prog, "uInk")
          uAccent = gl.getUniformLocation(prog, "uAccent")
        } else {
          prog = null
        }
      }
    }

    let lastP = 0
    let boxW = 1
    let boxH = 1

    const draw = (rawP: number) => {
      const p = Math.min(1, Math.max(0, rawP))
      lastP = p
      const front = -0.26 + 1.52 * p // starts well below cards so zero sliver ever leaks at p = 0

      // 1. Update SVG mask covering the stationary cards layer (so live GlyphBackground shows everywhere unrevealed)
      if (cardsLayer) {
        if (p <= 0.01) {
          cardsLayer.style.visibility = "hidden"
          cardsLayer.style.pointerEvents = "none"
          cardsLayer.style.maskImage = "url(#beyond-ink-mask)"
          cardsLayer.style.webkitMaskImage = "url(#beyond-ink-mask)"
          rectEl.setAttribute("y", (boxH + 220).toFixed(2))
        } else if (p >= 0.995) {
          cardsLayer.style.visibility = "visible"
          cardsLayer.style.pointerEvents = "auto"
          cardsLayer.style.maskImage = "none"
          cardsLayer.style.webkitMaskImage = "none"
        } else {
          cardsLayer.style.visibility = "visible"
          cardsLayer.style.pointerEvents = p >= 0.94 ? "auto" : "none"
          cardsLayer.style.maskImage = "url(#beyond-ink-mask)"
          cardsLayer.style.webkitMaskImage = "url(#beyond-ink-mask)"
          const yPx = (1 - front) * boxH
          rectEl.setAttribute("y", yPx.toFixed(2))
        }
      }

      // 2. Render rising WebGL2 ink rim & droplets directly along that exact front
      if (gl && prog) {
        const W = canvas.width
        const H = canvas.height
        if (W && H) {
          gl.viewport(0, 0, W, H)
          gl.uniform2f(uRes, W, H)
          gl.uniform1f(uProg, p)
          gl.uniform1f(uFeath, 0.085)
          gl.uniform1f(uGrain, 0.42)
          gl.uniform3f(uInk, 0.0902, 0.0784, 0.0706)   // #171412 Obsidian Ink
          gl.uniform3f(uAccent, 1.0, 0.302, 0.180)      // #ff4d2e Signal Vermilion glint
          gl.clearColor(0, 0, 0, 0)
          gl.clear(gl.COLOR_BUFFER_BIT)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
      }
    }

    const parent = canvas.parentElement
    const resize = () => {
      if (!parent || !cardsLayer) return
      const r = parent.getBoundingClientRect()
      const cr = cardsLayer.getBoundingClientRect()
      boxW = Math.max(1, Math.round(cr.width))
      boxH = Math.max(1, Math.round(cr.height))

      // Pixel-exact mask geometry on the cards layer so displacement scale is deterministic across browsers
      maskEl.setAttribute("x", String(-80))
      maskEl.setAttribute("y", String(-140))
      maskEl.setAttribute("width", String(boxW + 160))
      maskEl.setAttribute("height", String(boxH + 280))
      filterEl.setAttribute("x", String(-80))
      filterEl.setAttribute("y", String(-160))
      filterEl.setAttribute("width", String(boxW + 160))
      filterEl.setAttribute("height", String(boxH + 340))
      rectEl.setAttribute("x", String(-80))
      rectEl.setAttribute("width", String(boxW + 160))
      rectEl.setAttribute("height", String(boxH + 340))

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const W = Math.max(1, Math.round(r.width * dpr))
      const H = Math.max(1, Math.round(r.height * dpr))
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      draw(lastP)
    }

    const ro = new ResizeObserver(resize)
    if (parent) ro.observe(parent)
    if (cardsLayer) ro.observe(cardsLayer)
    resize()

    const onProgress = (e: Event) => {
      const val = (e as CustomEvent<number>).detail
      if (typeof val === "number") draw(val)
    }
    window.addEventListener("beyond-ink-progress", onProgress)

    return () => {
      ro.disconnect()
      window.removeEventListener("beyond-ink-progress", onProgress)
      if (cardsLayer) {
        cardsLayer.style.visibility = ""
        cardsLayer.style.pointerEvents = ""
        cardsLayer.style.maskImage = ""
        cardsLayer.style.webkitMaskImage = ""
      }
      if (gl) {
        if (buf) gl.deleteBuffer(buf)
        if (vao) gl.deleteVertexArray(vao)
        if (prog) gl.deleteProgram(prog)
      }
    }
  }, [])

  if (hidden) return null

  return (
    <>
      <svg
        ref={svgRef}
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute", pointerEvents: "none" }}
      >
        <defs>
          <filter id="beyond-ink-edge" ref={filterRef} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.011 0.022" numOctaves="4" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="95" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <mask id="beyond-ink-mask" ref={maskRef} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
            <rect ref={rectRef} x="-80" y="600" width="1200" height="900" fill="white" filter="url(#beyond-ink-edge)" />
          </mask>
        </defs>
      </svg>
      <canvas ref={canvasRef} className="beyond-ink-canvas" aria-hidden="true" />
    </>
  )
}

export default InkRevealOverlay
