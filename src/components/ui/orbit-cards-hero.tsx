"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";

/**
 * OrbitCardsHero — editorial 3D orbiting ring of curved glass and project
 * cards around a centered framed portrait, flanked by two floating cards on
 * pulsing SVG connectors, rotating corner badge, and clean pill CTAs.
 * Background is transparent so the global GlyphBackground shines right behind it.
 */

export type OrbitPanel = {
  angle: number;
  arc: number;
  y: number;
  height: number;
  kind: "card" | "tile" | "glass" | "accent";
  icon?: "flag" | "dumbbell" | "signal" | "jet" | "bolt" | "doc" | "behance";
  title?: string;
  subtitle?: string;
  iconBg?: string;
  image?: string;
  imagePos?: string;
  width?: number;
};

export interface OrbitHeroProps {
  titleLine1?: string;
  titleLine2?: string;
  subtitle?: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  portrait?: string;
  portraitAlt?: string;
  leftCard?: { title: string; subtitle: string; href?: string };
  rightCard?: { title: string; subtitle: string; href?: string; logos?: string[] };
  badgeText?: string;
  trustedLabel?: string;
  trustedLogos?: string[];
  rightCornerLabel?: string;
  panels?: OrbitPanel[];
  ringSeconds?: number;
  className?: string;
}

const DEFAULT_PANELS: OrbitPanel[] = [
  // Upper band — 5 project cards spaced evenly every 72° (zero overlap guaranteed)
  { angle: 0, arc: 32, width: 204, y: -34, height: 78, kind: "card", icon: "flag", iconBg: "ic-v", title: "Race For Real", subtitle: "500 Hz F1 browser sim", image: "/games/race-for-real.webp" },
  { angle: 72, arc: 32, width: 200, y: -28, height: 78, kind: "card", icon: "signal", iconBg: "ic-o", title: "SignalX", subtitle: "AI startup intelligence" },
  { angle: 144, arc: 32, width: 196, y: -30, height: 78, kind: "card", icon: "jet", iconBg: "ic-b", title: "Real-fly-hit", subtitle: "3D air racing" },
  { angle: 216, arc: 32, width: 200, y: -26, height: 78, kind: "card", icon: "bolt", iconBg: "ic-t", title: "running-IRL", subtitle: "3D temple runner" },
  { angle: 288, arc: 32, width: 194, y: -32, height: 78, kind: "card", icon: "behance", iconBg: "ic-be", title: "UI Vault", subtitle: "Behance case studies" },

  // Lower band — 2 cards + 4 real visuals spaced evenly every 60° (staggered 30° from upper band)
  { angle: 30, arc: 32, width: 202, y: 88, height: 76, kind: "card", icon: "dumbbell", iconBg: "ic-k", title: "FitSura", subtitle: "Co-founder · Gym tech" },
  { angle: 90, arc: 26, width: 164, y: 92, height: 92, kind: "tile", image: "/games/race-for-real.webp", imagePos: "50% 50%" },
  { angle: 150, arc: 26, width: 164, y: 92, height: 92, kind: "tile", image: "/games/real-fly-hit.jpg?v=4", imagePos: "50% 50%" },
  { angle: 210, arc: 32, width: 196, y: 88, height: 76, kind: "card", icon: "doc", iconBg: "ic-p", title: "ResumeOS", subtitle: "AI career OS" },
  { angle: 270, arc: 26, width: 164, y: 92, height: 92, kind: "tile", image: "/games/running-irl.jpg?v=2", imagePos: "50% 38%" },
  { angle: 330, arc: 26, width: 164, y: 92, height: 92, kind: "tile", image: "/games/design-vault.jpg", imagePos: "50% 45%" },
];

const DEFAULT_LOGOS = [
  "/logos/react.svg",
  "/logos/typescript.svg",
  "/logos/threedotjs.svg",
  "/logos/antigravity.svg",
  "/logos/cloudflare.svg",
];

const CSS = `
:where(.oh *){box-sizing:border-box;margin:0;padding:0}
.oh{position:relative;width:100%;height:100svh;overflow:hidden;background:transparent}
.oh .oh-stage{position:absolute;left:50%;bottom:0;width:1440px;height:960px;transform:translateX(-50%) scale(var(--oh-s,1));transform-origin:center bottom;font-family:"Inter",system-ui,sans-serif;color:#171412;-webkit-font-smoothing:antialiased;line-height:normal;letter-spacing:normal;text-align:left;font-weight:400}
.oh a{color:inherit;text-decoration:none}
.oh .abs{position:absolute}

/* headline */
.oh .h1{left:0;right:0;top:64px;text-align:center;font-family:"Newsreader",Georgia,serif;color:#171412}
.oh .h1 .l1{display:block;font-weight:500;font-size:100px;line-height:88px;font-variation-settings:'opsz' 72;letter-spacing:-.055em}
.oh .h1 .l2{display:block;font-style:italic;font-weight:400;font-size:98px;line-height:92px;font-variation-settings:'opsz' 72;letter-spacing:-.05em;color:#ff4d2e}
.oh .sub{left:0;right:0;top:262px;text-align:center;font-size:16.5px;line-height:22.5px;color:#5c5f68;letter-spacing:-.01em}
.oh .cta-row{position:absolute;left:0;right:0;top:362px;display:flex;justify-content:center;gap:14px}
.oh .btn{height:48px;padding:0 24px;border-radius:24px;display:inline-flex;align-items:center;justify-content:center;gap:10px;font-size:15px;font-weight:500;letter-spacing:-.015em;cursor:pointer;transition:transform .25s,background .25s,box-shadow .25s}
.oh .go{background:#ff4d2e;color:#fff;box-shadow:0 12px 28px -12px rgba(255,77,46,.65)}
.oh .go:hover{background:#e63e21;transform:translateY(-1px)}
.oh .watch{background:rgba(255,255,255,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:inset 0 0 0 1px rgba(23,20,18,.12),0 8px 20px -12px rgba(0,0,0,.18);color:#171412}
.oh .watch:hover{background:#fff;transform:translateY(-1px)}
.oh .watch i{width:21px;height:21px;border-radius:50%;background:#171412;display:grid;place-items:center}
.oh .watch i svg{width:8px;height:8px;margin-left:1.5px}
.oh .btn svg{width:12px;height:12px;transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.oh .go:hover svg{transform:translateX(3px)}

/* centre: framed portrait in its 3D orbit of curved cards */
.oh .scene{left:0;top:0;width:1440px;height:960px;perspective:1980px;perspective-origin:880px 725px;pointer-events:none}
.oh .world{position:absolute;inset:0;transform-style:preserve-3d}
.oh .port-pedestal{position:absolute;left:395px;top:370px;width:650px;height:590px;transform:translateZ(0)}
.oh .port-pedestal img{width:100%;height:100%;object-fit:contain;object-position:50% bottom;display:block;opacity:var(--oh-port-op,1);transform:translateY(var(--oh-port-y,0px)) scale(var(--oh-port-scale,1));transform-origin:center center;filter:contrast(1.04) blur(var(--oh-port-blur,0px));will-change:opacity,transform,filter}
.oh .ringwrap{position:absolute;left:720px;top:676px;width:0;height:0;transform-style:preserve-3d}
.oh .orb{position:absolute;left:0;top:0;transform-style:preserve-3d;transform:rotateX(15.5deg) rotateZ(-2.8deg)}
.oh .spin,.oh .pnl{position:absolute;left:0;top:0;transform-style:preserve-3d}
.oh .path{position:absolute;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(23,20,18,.18);clip-path:inset(0 0 50% 0)}
.oh .pn-wrap{position:absolute;backface-visibility:visible;transition:opacity .35s}
.oh .pn{position:relative;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.82);box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 16px 34px -16px rgba(23,20,18,.28);transition:opacity .35s,background .35s,border-color .35s,box-shadow .35s}
.oh .pn.glass{background:linear-gradient(145deg,rgba(255,255,255,.78),rgba(246,244,240,.58));backdrop-filter:blur(18px) saturate(165%);-webkit-backdrop-filter:blur(18px) saturate(165%)}
.oh .pn.tile{background:#12151c center/cover no-repeat;border:1.5px solid rgba(255,255,255,.72);box-shadow:0 18px 38px -16px rgba(12,14,18,.42)}
.oh .pn.accent{background:linear-gradient(135deg,#111318 0%,#26211e 48%,#ff4d2e 100%);border:1px solid rgba(255,255,255,.3)}
.oh .pn .ct{position:absolute;inset:0;transition:opacity .3s}
.oh .bk .pn .ct{opacity:0}
.oh .bk .pn,.oh .bk .pn.tile,.oh .bk .pn.accent{background:rgba(232,229,221,.5)!important;border-color:rgba(255,255,255,.4)!important;box-shadow:none!important;backdrop-filter:blur(6px)!important;-webkit-backdrop-filter:blur(6px)!important}
.oh .pn i{position:absolute;left:13px;top:50%;width:32px;height:32px;margin-top:-16px;border-radius:10px;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 6px 12px -5px rgba(0,0,0,.28)}
.oh .pn i svg{width:16px;height:16px}
.oh .pn b{position:absolute;left:54px;right:12px;font-size:15.5px;font-weight:700;letter-spacing:-.025em;color:#111318;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oh .pn small{position:absolute;left:54px;right:12px;font-size:10.5px;font-weight:500;color:#4f535e;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oh .ic-v{background:linear-gradient(150deg,#ff6e54,#ff4d2e)}.oh .ic-p{background:linear-gradient(150deg,#a78bfa,#6d4aff)}.oh .ic-o{background:linear-gradient(150deg,#ffb066,#ff6a1a)}.oh .ic-b{background:linear-gradient(150deg,#60a5fa,#2563eb)}.oh .ic-k{background:linear-gradient(150deg,#2a2d35,#0c0e12)}.oh .ic-t{background:linear-gradient(150deg,#34d399,#059669)}.oh .ic-be{background:linear-gradient(150deg,#3b82f6,#1769ff)}

/* connector lines */
.oh .lines{left:0;top:0;width:1440px;height:960px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:rgba(23,20,18,.22);stroke-width:1.15}
.oh .lines .pulse{stroke:#ff4d2e;stroke-width:1.8;stroke-linecap:round;stroke-dasharray:28 600;animation:oh-pulse 5.2s cubic-bezier(.45,0,.3,1) 1.2s infinite both}
.oh .lines .pulse.r{animation-delay:3.2s}

/* floating corner cards — true frosted glassmorphism */
.oh .card{position:absolute;border-radius:22px;background:linear-gradient(145deg,rgba(255,255,255,.68),rgba(246,244,240,.46));backdrop-filter:blur(24px) saturate(165%);-webkit-backdrop-filter:blur(24px) saturate(165%);border:1px solid rgba(255,255,255,.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(23,20,18,.04),0 0 0 1px rgba(23,20,18,.06),0 24px 48px -22px rgba(23,20,18,.24);cursor:pointer;overflow:hidden;transition:transform .35s cubic-bezier(.16,1,.3,1),box-shadow .35s,border-color .35s}
.oh .card:hover{border-color:rgba(255,77,46,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.98),0 0 0 1px rgba(255,77,46,.2),0 28px 52px -22px rgba(255,77,46,.22)}
.oh .cardL{left:96px;top:248px;width:220px;height:198px;transform:rotate(-6deg)}
.oh .cardR{left:1120px;top:336px;width:224px;height:198px;transform:rotate(6.5deg)}
.oh .cardL .wave{position:absolute;left:24px;top:24px;width:36px;height:36px;border-radius:50%;background:#ff4d2e;display:flex;align-items:center;justify-content:center;gap:2.5px;box-shadow:0 8px 18px -6px rgba(255,77,46,.55)}
.oh .wave b{width:2px;border-radius:2px;background:#fff;animation:oh-eq 1.2s ease-in-out infinite}
.oh .wave b:nth-child(1){height:5px;animation-delay:-.2s}.oh .wave b:nth-child(2){height:11px;animation-delay:-.5s}.oh .wave b:nth-child(3){height:16px;animation-delay:-.1s}.oh .wave b:nth-child(4){height:11px;animation-delay:-.7s}.oh .wave b:nth-child(5){height:5px;animation-delay:-.35s}
.oh .card h4{position:absolute;font-size:19px;line-height:22px;font-weight:700;letter-spacing:-.025em;color:#111318}
.oh .card p{position:absolute;font-size:13.5px;line-height:18px;color:#4f535e;letter-spacing:-.01em}
.oh .cardL h4{left:24px;top:82px;right:22px}.oh .cardL p{left:24px;top:116px;right:22px}
.oh .cardR h4{left:24px;top:82px;right:22px}.oh .cardR p{left:24px;top:116px;right:22px}
.oh .oh-logo-stack{position:absolute;left:24px;top:24px;display:flex;align-items:center;padding:0;margin:0;overflow:visible}
.oh .oh-logo-stack i{width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(23,20,18,.1),0 6px 14px -6px rgba(0,0,0,.2);margin-right:-9px;display:grid;place-items:center;overflow:hidden;position:relative;flex:none}
.oh .oh-logo-stack i img{width:17px;height:17px;object-fit:contain;display:block;filter:grayscale(1) brightness(.18) contrast(1.35)}
.oh .oh-logo-stack i.plus{background:#111318;color:#fff;font-style:normal;font-size:15px;font-weight:600;box-shadow:0 6px 14px -5px rgba(0,0,0,.28),0 0 0 2px rgba(255,255,255,.9)}

/* badge */
.oh .badge{left:1262px;top:132px;width:96px;height:96px}
.oh .badge .orb-badge{width:96px;height:96px;animation:oh-spin 22s linear infinite}
.oh .badge text{font-family:"Inter",sans-serif;font-size:8.6px;font-weight:600;letter-spacing:.2em;fill:#171412}
.oh .badge .star{position:absolute;left:33px;top:33px;width:30px;height:30px}

/* corners */
.oh .tl-line{left:84px;top:724px;width:29px;height:2px;background:#ff4d2e;border-radius:1px}
.oh .trusted{left:84px;top:742px;font-size:15px;line-height:20px;color:#5c5f68;letter-spacing:-.01em}
.oh .avs{left:84px;top:798px;display:flex}
.oh .avs i{width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(23,20,18,.1),0 4px 12px -6px rgba(0,0,0,.16);margin-right:-8px;display:grid;place-items:center}
.oh .avs i img{width:16px;height:16px;object-fit:contain;display:block;filter:grayscale(1) brightness(.18) contrast(1.35)}
.oh .avs i.plus{background:#ff4d2e;color:#fff;font-style:normal;font-size:16px;font-weight:600;box-shadow:0 6px 16px -6px rgba(255,77,46,.5),0 0 0 2px #f6f4f0}
.oh .br-star{left:1272px;top:764px;width:22px;height:24px}
.oh .br-line{left:1224px;top:808px;width:28px;height:2px;background:#ff4d2e;border-radius:1px}
.oh .calm{left:1270px;top:802px;font-size:16px;line-height:20px;color:#5c5f68;letter-spacing:-.01em}

@keyframes oh-floatA{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -9px;rotate:-1.2deg}}
@keyframes oh-floatB{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -8px;rotate:1.4deg}}
@keyframes oh-pulse{0%{stroke-dashoffset:28;opacity:0}8%{opacity:1}55%{opacity:1}70%,100%{stroke-dashoffset:-330;opacity:0}}
@keyframes oh-spin{to{transform:rotate(360deg)}}
@keyframes oh-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.78) rotate(45deg)}}
@keyframes oh-eq{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}

.oh .cardL .float{animation:oh-floatA 6s ease-in-out infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out infinite}
.oh .float{position:absolute;inset:0;border-radius:inherit}
.oh .badge .star,.oh .br-star{animation:oh-twinkle 4s ease-in-out infinite}
`;

const ICONS: Record<NonNullable<OrbitPanel["icon"]>, string> = {
  // Checkered racing flag (Race For Real)
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
  // Dumbbell (FitSura gym ecosystem)
  dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>',
  // Radar signal wave (SignalX)
  signal: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h4l3-7 4 14 3-7h6"/></svg>',
  // Fighter jet / plane (Real-fly-hit)
  jet: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
  // Sprint / lightning bolt (running-IRL)
  bolt: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>',
  // Document / CV (ResumeOS)
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
  // Behance Bē monogram (UI Vault)
  behance: '<svg viewBox="0 0 24 24" fill="#fff"><text x="12" y="16.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="900">Bē</text></svg>',
};

function renderPanelInner(p: OrbitPanel, W: string, H: number) {
  if (p.kind === "card") {
    const bgStyle = p.image
      ? `background:linear-gradient(90deg,rgba(255,255,255,.97) 52%,rgba(255,255,255,.42)),url(${p.image}) center/cover;`
      : "";
    const ic = ICONS[p.icon ?? "signal"];
    return `<div class="pn glass" style="width:${W}px;height:${H}px;${bgStyle}"><div class="ct"><i class="${p.iconBg ?? "ic-v"}">${ic}</i><b style="top:${H / 2 - 19}px">${p.title ?? ""}</b><small style="top:${H / 2 + 3}px">${p.subtitle ?? ""}</small></div></div>`;
  }
  if (p.kind === "tile" && p.image) {
    return `<div class="pn tile" style="width:${W}px;height:${H}px;background-image:url(${p.image});background-position:${p.imagePos ?? "50% 50%"}"></div>`;
  }
  return `<div class="pn ${p.kind}" style="width:${W}px;height:${H}px"></div>`;
}

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export function OrbitHero({
  titleLine1 = "Build things",
  titleLine2 = "to solve problems.",
  subtitle = "3D browser games, full-stack AI tools & FitSura,\nbuilt with craft and shipped daily on GitHub.",
  primaryCta = { label: "Explore work", href: "#work" },
  secondaryCta = { label: "Practice stats", href: "#practice" },
  portrait = "/person.png",
  portraitAlt = "Portrait",
  leftCard = {
    title: "Ship things",
    subtitle: "3D games, AI workflows & FitSura.",
    href: "#work",
  },
  rightCard = {
    title: "32+ live repos",
    subtitle: "Daily commits, UI systems & shipped apps.",
    href: "#practice",
    logos: ["/logos/antigravity.svg", "/logos/typescript.svg", "/logos/threedotjs.svg"],
  },
  badgeText = "DESIGN • BUILD • SHIP • REPEAT —",
  trustedLabel = "3D games, AI workflows &\nmodern web architecture.",
  trustedLogos = DEFAULT_LOGOS,
  rightCornerLabel = "Less noise.\nMore ship.",
  panels = DEFAULT_PANELS,
  ringSeconds = 42,
  className,
}: OrbitHeroProps) {
  const root = useRef<HTMLElement>(null);
  const scaleRef = useRef(1);
  const spinRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current!;
    const update = () => {
      const w = el.getBoundingClientRect().width || window.innerWidth;
      const h = el.getBoundingClientRect().height || window.innerHeight;
      const s = Math.min(w / 1440, h / 960);
      scaleRef.current = s;
      el.style.setProperty("--oh-s", String(s));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  // Only the portrait stays stuck in place and slowly fades as the rest of the section scrolls normally upward.
  useLayoutEffect(() => {
    const el = root.current!;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const ease = (t: number) => t * t * (3 - 2 * t);

    if (reduced) {
      el.style.setProperty("--oh-port-op", "1");
      el.style.setProperty("--oh-port-y", "0px");
      el.style.setProperty("--oh-port-scale", "1");
      el.style.setProperty("--oh-port-blur", "0px");
      return;
    }

    const apply = (dy: number, h: number) => {
      const p = h > 0 ? clamp(dy / (h * 0.85)) : 0;
      const e = ease(p);
      const s = Math.max(0.01, scaleRef.current);
      el.style.setProperty("--oh-port-y", `${(dy / s).toFixed(2)}px`);
      el.style.setProperty("--oh-port-op", (1 - e).toFixed(4));
      el.style.setProperty("--oh-port-scale", (1 - e * 0.04).toFixed(4));
      el.style.setProperty("--oh-port-blur", `${(e * 4.5).toFixed(2)}px`);
    };

    const getTarget = () => {
      const r = el.getBoundingClientRect();
      return Math.max(0, -r.top);
    };

    let curDy = getTarget();
    apply(curDy, el.offsetHeight);

    let raf = 0;
    let last = performance.now();
    let visible = true;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const goalDy = getTarget();
      const k = 1 - Math.exp(-dt / 85);
      curDy += (goalDy - curDy) * k;
      if (Math.abs(goalDy - curDy) < 0.2) curDy = goalDy;
      apply(curDy, el.offsetHeight);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(el);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const spin = spinRef.current!;
    const R = 352;
    const SPEED = 360 / ringSeconds;
    spin.innerHTML = "";
    spin.parentNode!.querySelector(".path")?.remove();
    const path = document.createElement("div");
    path.className = "path";
    path.style.cssText = `width:${2 * (R + 3)}px;height:${2 * (R + 3)}px;left:${-(R + 3)}px;top:${-(R + 3)}px;transform:translateY(-52px) rotateX(90deg)`;
    spin.parentNode!.insertBefore(path, spin);

    // Single seamless 3D tangent card per panel — zero slices, zero seam stripes, true backdrop blur
    const rendered = panels.map((p) => {
      const W = p.width ?? Math.round(R * p.arc * (Math.PI / 180));
      const el = document.createElement("div");
      el.className = "pnl";
      el.innerHTML = `<div class="pn-wrap" style="width:${W}px;height:${p.height}px;left:${-W / 2}px;top:${p.y - p.height / 2}px;transform:rotateY(${p.angle}deg) translateZ(${R}px)">${renderPanelInner(p, String(W), p.height)}</div>`;
      spin.appendChild(el);
      return { el, phi: p.angle, back: null as boolean | null };
    });

    const place = (a: number) => {
      spin.style.transform = `rotateY(${a.toFixed(2)}deg)`;
      rendered.forEach((p) => {
        const b = Math.cos(((p.phi + a) * Math.PI) / 180) < 0.02;
        if (b !== p.back) {
          p.back = b;
          p.el.classList.toggle("bk", b);
        }
      });
    };

    place(0);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return () => path.remove();

    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      place(((now - t0) / 1000) * SPEED);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      path.remove();
    };
  }, [panels, ringSeconds]);

  const subLines = subtitle.split("\n");
  const trustedLines = trustedLabel.split("\n");
  const cornerLines = rightCornerLabel.split("\n");

  return (
    <section ref={root} className={"oh" + (className ? " " + className : "")} aria-label={`${titleLine1} ${titleLine2}`}>
      <style>{CSS}</style>
      <div className="oh-stage">
        <h2 className="abs h1">
          <span className="l1">{titleLine1}</span>
          <span className="l2">{titleLine2}</span>
        </h2>
        <p className="abs sub">
          {subLines.map((line, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {line}
            </span>
          ))}
        </p>

        <svg className="abs lines" viewBox="0 0 1440 960" aria-hidden="true">
          <path className="base" style={{ "--len": "240" } as CSSProperties} d="M214 434C214 510 264 590 426 606" />
          <path className="base" style={{ "--len": "230" } as CSSProperties} d="M1222 528C1218 594 1172 642 1012 658" />
          <path className="pulse" d="M214 434C214 510 264 590 426 606" />
          <path className="pulse r" d="M1222 528C1218 594 1172 642 1012 658" />
        </svg>

        <div className="abs scene">
          <div className="world">
            {portrait && (
              <div className="port-pedestal">
                <img src={portrait} alt={portraitAlt} />
              </div>
            )}
            <div className="ringwrap">
              <div className="orb">
                <div className="spin" ref={spinRef} />
              </div>
            </div>
          </div>
        </div>

        <a className="card cardL" href={leftCard.href ?? "#work"}>
          <div className="float" style={{ position: "absolute", inset: 0, borderRadius: "inherit" }}>
            <span className="wave" aria-hidden="true">
              <b />
              <b />
              <b />
              <b />
              <b />
            </span>
            <h4>{leftCard.title}</h4>
            <p>{leftCard.subtitle}</p>
          </div>
        </a>

        <a className="card cardR" href={rightCard.href ?? "#practice"}>
          <div className="float" style={{ position: "absolute", inset: 0, borderRadius: "inherit" }}>
            <span className="oh-logo-stack" aria-hidden="true">
              {(rightCard.logos ?? []).map((src, i) => (
                <i key={i}>
                  <img src={src} alt="" />
                </i>
              ))}
              <i className="plus">+</i>
            </span>
            <h4>{rightCard.title}</h4>
            <p>{rightCard.subtitle}</p>
          </div>
        </a>

        <div className="abs badge" aria-hidden="true">
          <svg className="orb-badge" viewBox="0 0 96 96">
            <defs>
              <path id="oh-circ" d="M48 48m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0" />
            </defs>
            <text>
              <textPath href="#oh-circ" startOffset="0" textLength="232">
                {badgeText}
              </textPath>
            </text>
          </svg>
          <svg className="star" viewBox="-15 -15 30 30">
            <path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" fill="#ff4d2e" />
          </svg>
        </div>

        <span className="abs tl-line" aria-hidden="true" />
        <p className="abs trusted">
          {trustedLines.map((line, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
        <div className="abs avs" aria-hidden="true">
          {trustedLogos.map((src, i) => (
            <i key={i}>
              <img src={src} alt="" />
            </i>
          ))}
          <i className="plus">+</i>
        </div>

        <svg className="abs br-star" viewBox="-11 -12 22 24" aria-hidden="true">
          <path d="M0-12C.8-3.2 2.4-1.2 10 0C2.4 1.2.8 3.2 0 12C-.8 3.2-2.4 1.2-10 0C-2.4-1.2-.8-3.2 0-12Z" fill="#ff4d2e" />
        </svg>
        <span className="abs br-line" aria-hidden="true" />
        <p className="abs calm">
          {cornerLines.map((line, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

export default OrbitHero;
