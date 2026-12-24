import type { ReactNode } from 'react'
import type { HelixProject } from '@/components/ui/helix-ribbon-hero'

const svgToDataUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`

// Helper to build a deterministic mini contribution graph SVG for the GitHub card
function buildGraphSvgCells() {
  const cols = 14
  const rows = 5
  const colors = ['#20242c', 'rgba(255,77,46,0.28)', 'rgba(255,77,46,0.52)', 'rgba(255,77,46,0.78)', '#ff4d2e']
  const out: string[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seed = (r * 17 + c * 31 + r * c * 7) % 11
      const level = seed < 2 ? 0 : seed < 4 ? 1 : seed < 7 ? 2 : seed < 9 ? 3 : 4
      const x = 44 + c * 38
      const y = 44 + r * 34
      out.push(`<rect x="${x}" y="${y}" width="26" height="24" rx="4" fill="${colors[level]}"/>`)
    }
  }
  return out.join('')
}

const DAY01_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#111318"/>
  <rect width="600" height="58" fill="#ff4d2e"/>
  <text x="36" y="36" fill="#111318" font-family="monospace" font-size="16" font-weight="700" letter-spacing="2">CHAPTER 01</text>
  <text x="444" y="36" fill="#111318" font-family="monospace" font-size="16" font-weight="700" letter-spacing="1">CSE · YEAR 01</text>
  <text x="42" y="294" fill="#ff4d2e" font-family="Georgia,serif" font-size="180" font-style="italic" font-weight="500">01</text>
  <text x="270" y="210" fill="#ff8266" font-family="monospace" font-size="18" font-weight="700" letter-spacing="2">DAY ONE</text>
  <text x="270" y="256" fill="#f0eee8" font-family="system-ui,sans-serif" font-size="28" font-weight="800">B.TECH, COMPUTER</text>
  <text x="270" y="294" fill="#f0eee8" font-family="system-ui,sans-serif" font-size="28" font-weight="800">SCIENCE &amp; ENG.</text>
</svg>
`)

const CODE_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#0c0e12"/>
  <circle cx="48" cy="46" r="7" fill="#ff4d2e"/>
  <circle cx="72" cy="46" r="7" fill="#323744"/>
  <circle cx="96" cy="46" r="7" fill="#323744"/>
  <text x="518" y="52" fill="#6f7687" font-family="monospace" font-size="16">main.c</text>
  <text x="44" y="132" fill="#ff8266" font-family="monospace" font-size="25">#include &lt;stdio.h&gt;</text>
  <text x="44" y="196" fill="#f0eee8" font-family="monospace" font-size="25">int main(void) {</text>
  <text x="82" y="242" fill="#f0eee8" font-family="monospace" font-size="25">printf(<tspan fill="#ff4d2e">"hello, world\\n"</tspan>);</text>
  <text x="82" y="288" fill="#ff8266" font-family="monospace" font-size="25">return <tspan fill="#f0eee8">0;</tspan></text>
  <text x="44" y="334" fill="#f0eee8" font-family="monospace" font-size="25">}</text>
</svg>
`)

const GITHUB_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#14171f"/>
  ${buildGraphSvgCells()}
  <text x="44" y="282" fill="#f0eee8" font-family="system-ui,sans-serif" font-size="34" font-weight="800" letter-spacing="-1">@INEXPERT-TRIFLER</text>
  <text x="44" y="324" fill="#9399a8" font-family="system-ui,sans-serif" font-size="20">TypeScript, JavaScript, Python &amp; Go</text>
  <text x="44" y="352" fill="#ff8266" font-family="monospace" font-size="16" font-weight="700">1,317+ CONTRIBUTIONS · 30 REPOS</text>
</svg>
`)

const DUO_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#111318"/>
  <rect width="196" height="400" fill="#ff4d2e"/>
  <text x="28" y="354" fill="#111318" font-family="monospace" font-size="16" font-weight="700" letter-spacing="1.5">AI PAIR STACK</text>
  <text x="234" y="148" fill="#f0eee8" font-family="Georgia,serif" font-size="58" font-weight="500">CLAUDE</text>
  <text x="234" y="222" fill="#f0eee8" font-family="Georgia,serif" font-size="58" font-weight="500"><tspan fill="#ff4d2e">×</tspan> CODEX</text>
  <text x="234" y="296" fill="#f0eee8" font-family="Georgia,serif" font-size="44" font-weight="500"><tspan fill="#ff4d2e">×</tspan> ANTIGRAVITY</text>
</svg>
`)

const FLUX_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#0f1116"/>
  <circle cx="48" cy="46" r="7" fill="#ff4d2e"/>
  <circle cx="72" cy="46" r="7" fill="#323744"/>
  <circle cx="96" cy="46" r="7" fill="#323744"/>
  <text x="412" y="52" fill="#ff8266" font-family="monospace" font-size="16">fitsura.config.ts</text>
  <text x="44" y="138" fill="#ff4d2e" font-family="monospace" font-size="23">const <tspan fill="#f0eee8">fitsura = {</tspan></text>
  <text x="74" y="186" fill="#9ea5b5" font-family="monospace" font-size="23">role: <tspan fill="#f0eee8">"Co-Founder",</tspan></text>
  <text x="74" y="234" fill="#9ea5b5" font-family="monospace" font-size="23">focus: <tspan fill="#f0eee8">"Gym Ecosystem",</tspan></text>
  <text x="74" y="282" fill="#9ea5b5" font-family="monospace" font-size="23">status: <tspan fill="#ff4d2e">"shipping"</tspan></text>
  <text x="44" y="330" fill="#f0eee8" font-family="monospace" font-size="23">};</text>
</svg>
`)

const STAT_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#f6f4f0"/>
  <rect width="600" height="58" fill="#111318"/>
  <text x="36" y="36" fill="#f0eee8" font-family="monospace" font-size="16" font-weight="700" letter-spacing="2">FITSURA ECOSYSTEM</text>
  <rect x="440" y="15" width="128" height="28" rx="4" fill="#ff4d2e"/>
  <text x="454" y="34" fill="#ffffff" font-family="monospace" font-size="13" font-weight="700">CO-FOUNDER</text>
  <text x="44" y="218" fill="#ff4d2e" font-family="system-ui,sans-serif" font-size="122" font-weight="900" letter-spacing="-5">0<tspan fill="#111318" font-size="72">→</tspan>1</text>
  <text x="320" y="182" fill="#111318" font-family="Georgia,serif" font-size="42" font-style="italic">Gym</text>
  <text x="320" y="222" fill="#111318" font-family="Georgia,serif" font-size="42" font-style="italic">Ecosystem</text>
  <text x="44" y="302" fill="#3f444f" font-family="system-ui,sans-serif" font-size="22" font-weight="600">Building connected software for modern gyms</text>
  <text x="44" y="348" fill="#111318" font-family="monospace" font-size="15" font-weight="700" letter-spacing="1.5">WEB  ·  MEMBER APP  ·  COACH OS</text>
</svg>
`)

const GRAPH_LEVELS = [
  0, 1, 2, 0, 3, 4, 2, 1, 3, 4, 2, 0, 3, 2,
  1, 3, 4, 2, 1, 2, 4, 3, 2, 4, 3, 1, 2, 4,
  2, 0, 3, 4, 2, 3, 1, 2, 4, 3, 4, 2, 1, 3,
  0, 2, 1, 3, 4, 2, 3, 4, 1, 2, 3, 4, 2, 1,
  1, 3, 2, 4, 3, 1, 2, 3, 4, 2, 1, 3, 4, 2,
]

const cardBase =
  'w-full h-full flex flex-col justify-between p-[clamp(14px,2vw,24px)] text-left select-none'

function CardShell({ children, bg, color = '#f0eee8' }: { children: ReactNode; bg: string; color?: string }) {
  return (
    <div className={cardBase} style={{ background: bg, color }}>
      {children}
    </div>
  )
}

export const ABOUT_HELIX_CARDS: HelixProject[] = [
  {
    src: DAY01_SVG,
    title: 'Day 01 · B.Tech CSE',
    href: '#hire',
    renderCard: () => (
      <CardShell bg="radial-gradient(circle at 50% 45%, #ff6b4f, #ff4d2e)" color="#111318">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-70">Bengaluru, 2025</span>
        <span
          className="leading-[0.88] tracking-[-0.03em] font-medium"
          style={{ fontFamily: "'Cormorant', Georgia, serif", fontSize: 'clamp(42px, 5vw, 72px)' }}
        >
          DAY 01
        </span>
        <span className="text-[clamp(11px,1.2vw,16px)] font-extrabold uppercase leading-[1.08] tracking-[-0.02em]">
          B.Tech, Computer
          <br />
          Science &amp; Engineering
        </span>
      </CardShell>
    ),
  },
  {
    src: CODE_SVG,
    title: 'First Program · 2025',
    href: '#work',
    renderCard: () => (
      <CardShell bg="#0c0e12" color="#f0eee8">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff4d2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#323744]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#323744]" />
          </div>
          <span className="text-[10px] font-mono text-[#7c8396]">main.c</span>
        </div>
        <pre
          className="m-0 text-[clamp(10px,1.05vw,14px)] leading-[1.6] font-mono overflow-hidden"
          style={{ fontFamily: "'IBM Plex Mono', ui-monospace, monospace" }}
        >
          <span className="text-[#ff8266]">#include</span> &lt;stdio.h&gt;{'\n\n'}
          <span className="text-[#ff8266]">int</span> main(<span className="text-[#9ea5b5]">void</span>) {'{\n'}
          {'  '}printf(<span className="text-[#ff4d2e]">"hello, world\n"</span>);{'\n'}
          {'  '}<span className="text-[#ff8266]">return</span> 0;{'\n'}
          {'}'}
        </pre>
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7c8396]">First commit · C</span>
      </CardShell>
    ),
  },
  {
    src: GITHUB_SVG,
    title: 'Every Day on GitHub',
    href: '#practice',
    renderCard: () => (
      <CardShell bg="#111318" color="#f0eee8">
        <div className="grid grid-cols-14 gap-[3px]">
          {GRAPH_LEVELS.map((lv, i) => (
            <span
              key={i}
              className="aspect-square rounded-[2px]"
              style={{
                background:
                  lv === 0
                    ? '#20242c'
                    : lv === 1
                      ? 'rgba(255,77,46,0.28)'
                      : lv === 2
                        ? 'rgba(255,77,46,0.52)'
                        : lv === 3
                          ? 'rgba(255,77,46,0.78)'
                          : '#ff4d2e',
              }}
            />
          ))}
        </div>
        <div>
          <p className="m-0 text-[clamp(14px,1.6vw,21px)] font-extrabold uppercase leading-[0.95] tracking-[-0.03em]">
            Every day on GitHub
          </p>
          <p className="m-0 mt-1 text-[clamp(10px,0.95vw,12px)] text-[#9ea5b5] leading-[1.3]">
            DSA in C, Java, website clones and learning in public.
          </p>
        </div>
      </CardShell>
    ),
  },
  {
    src: DUO_SVG,
    title: 'Claude × Codex',
    href: '#work',
    renderCard: () => (
      <CardShell bg="#ff4d2e" color="#111318">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-70">Building with AI · 2026</span>
        <div className="leading-[0.88]">
          <div className="text-[clamp(26px,3.2vw,44px)] font-black uppercase tracking-[-0.04em]">Claude</div>
          <div
            className="text-[clamp(28px,3.4vw,46px)] italic font-medium"
            style={{ fontFamily: "'Cormorant', Georgia, serif" }}
          >
            × Codex
          </div>
        </div>
        <span className="text-[clamp(11px,1.15vw,14px)] font-extrabold uppercase tracking-[0.02em]">
          My AI pair programmers
        </span>
      </CardShell>
    ),
  },
  {
    src: FLUX_SVG,
    title: 'Flux Interpreter REPL',
    href: '#work',
    renderCard: () => (
      <CardShell bg="#0c0e12" color="#f0eee8">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff4d2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#323744]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#323744]" />
          </div>
          <span className="text-[10px] font-mono text-[#7c8396]">flux repl</span>
        </div>
        <div
          className="text-[clamp(10px,1.05vw,13px)] leading-[1.7] font-mono"
          style={{ fontFamily: "'IBM Plex Mono', ui-monospace, monospace" }}
        >
          <div>
            <span className="text-[#ff4d2e]">&gt;</span> nums = [1, 2, 3, 4]
          </div>
          <div>
            <span className="text-[#ff4d2e]">&gt;</span> nums |&gt; map(x =&gt; x * 2)
          </div>
          <div className="text-[#ff8266] font-semibold">
            [2, 4, 6, 8]<span className="inline-block w-2 h-3.5 ml-1 bg-[#ff4d2e] align-middle" />
          </div>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7c8396]">TypeScript · Pipeline</span>
      </CardShell>
    ),
  },
  {
    src: STAT_SVG,
    title: 'Horizon County · 36.7km',
    href: '#work',
    renderCard: () => (
      <CardShell bg="#232833" color="#f0eee8">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9ea5b5]">
          Horizon County · Three.js
        </span>
        <div className="leading-[0.82] font-black tracking-[-0.05em] text-[#ff4d2e] text-[clamp(44px,5.6vw,78px)]">
          36.7<small className="text-[0.34em] text-[#f0eee8] ml-1 tracking-normal font-bold">km</small>
        </div>
        <span className="text-[clamp(11px,1.15vw,15px)] font-bold text-[#eeece5]">
          of roads in a Three.js world
        </span>
      </CardShell>
    ),
  },
]
