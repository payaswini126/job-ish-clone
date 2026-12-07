import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { prefersReducedMotion, withTransition } from '../motion';
import Mascot from './Mascot';

interface Card {
  x: number; y: number; vx: number; vy: number; w: number; h: number;
  rot: number; vr: number; label: string; sub: string; color: string; landed: number; thrown: number;
}
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string; }

const ROLES: [string, string][] = [
  ['Product Designer', 'Kiteframe'], ['Data Analyst', 'Lumen Robotics'], ['Junior PM', 'Northwind'],
  ['UX Researcher', 'Saltwater'], ['Data Engineer', 'Fernhill'], ['BI Developer', 'Meadow'],
  ['Growth Analyst', 'Maple & Main'], ['Full Stack Dev', 'Brightloop'], ['Ops Analyst', 'Orbital'],
  ['Content Designer', 'Quillbox'], ['Research Analyst', 'Verdant'], ['Associate PM', 'Pixel Orchard'],
  ['Product Analyst', 'Tidepool'], ['Business Analyst', 'Pebble Health'],
];
const COLORS = ['#FFE15A', '#A8EFD0', '#C9B8FF', '#FF9FCB', '#8EC5FF', '#FFB98A'];
const CONFETTI = ['#7C5CFF', '#FF8A3D', '#FF9FCB', '#FFE15A', '#A8EFD0', '#1B1530'];

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const [offers, setOffers] = useState(0);
  const [inOrbit, setInOrbit] = useState(ROLES.length);
  const navigate = useNavigate();

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const reduced = prefersReducedMotion();
    let W = 0, H = 0, dpr = 1, raf = 0;
    let cards: Card[] = [];
    const sparks: Spark[] = [];
    const pointer = { x: -999, y: -999, down: false, prevX: 0, prevY: 0 };
    let dragged: Card | null = null;
    let grabDX = 0, grabDY = 0;
    let scrollBoost = 0, lastScroll = window.scrollY;
    let landedCount = 0;

    const zone = () => {
      const mobile = W < 760;
      return { x: mobile ? W * 0.5 : W * 0.8, y: mobile ? H - 190 : H * 0.62, r: mobile ? 54 : 92 };
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!cards.length) {
        const scale = W < 760 ? 0.78 : 1;
        const roles = W < 760 ? ROLES.slice(0, 7) : ROLES;
        cards = roles.map(([label, sub], i) => ({
          x: W < 760 ? W * (0.15 + Math.random() * 0.7) : W * (0.55 + Math.random() * 0.4), y: W < 760 ? H - 330 + Math.random() * 280 : H * (0.2 + Math.random() * 0.7),
          vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6,
          w: 168 * scale, h: 62 * scale, rot: (Math.random() - 0.5) * 0.4, vr: 0,
          label, sub, color: COLORS[i % COLORS.length], landed: 0, thrown: 0,
        }));
      }
    };

    const textRect = () => {
      const t = textRef.current?.getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      return t ? { x: t.left - c.left - 16, y: t.top - c.top - 16, w: t.width + 32, h: t.height + 32 } : null;
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const hit = (x: number, y: number) =>
      [...cards].reverse().find((c) => !c.landed && Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2) ?? null;

    const onMove = (e: PointerEvent) => {
      const p = local(e);
      pointer.prevX = pointer.x; pointer.prevY = pointer.y;
      pointer.x = p.x; pointer.y = p.y;
      if (dragged) {
        dragged.vx = (p.x - grabDX - dragged.x) * 0.6;
        dragged.vy = (p.y - grabDY - dragged.y) * 0.6;
        dragged.x = p.x - grabDX; dragged.y = p.y - grabDY;
      }
      canvas.style.cursor = dragged ? 'grabbing' : hit(p.x, p.y) ? 'grab' : 'default';
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      const c = hit(p.x, p.y);
      if (!c) return;
      dragged = c; grabDX = p.x - c.x; grabDY = p.y - c.y;
      cards = [...cards.filter((k) => k !== c), c];
      canvas.setPointerCapture(e.pointerId);
    };
    const onUp = () => { if (dragged) dragged.thrown = 90; dragged = null; };
    const onLeave = () => { pointer.x = -999; pointer.y = -999; };
    const onScroll = () => {
      const y = window.scrollY;
      scrollBoost = Math.min(6, scrollBoost + Math.abs(y - lastScroll) * 0.02);
      lastScroll = y;
    };

    const burst = (x: number, y: number) => {
      for (let i = 0; i < (reduced ? 0 : 36); i++) {
        const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 1, color: CONFETTI[i % CONFETTI.length] });
      }
    };

    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    };

    let t0 = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(2, (t - t0) / 16.67); t0 = t;
      ctx.clearRect(0, 0, W, H);
      const z = zone();
      const tr = textRect();
      const speed = reduced ? 0 : 1 + scrollBoost;
      scrollBoost *= 0.94;

      // Offer zone: pulsing dashed ring.
      const pulse = reduced ? 0 : Math.sin(t / 500) * 5;
      ctx.save();
      ctx.fillStyle = 'rgba(168,239,208,0.55)';
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r + pulse, 0, Math.PI * 2); ctx.fill();
      ctx.setLineDash([10, 10]); ctx.lineDashOffset = reduced ? 0 : -t / 40;
      ctx.strokeStyle = '#1B1530'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r + 14 + pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#1B1530'; ctx.textAlign = 'center';
      ctx.font = `600 ${W < 760 ? 11 : 13}px "JetBrains Mono", monospace`;
      ctx.fillText('OFFER ZONE', z.x, z.y - 4);
      ctx.font = `700 ${W < 760 ? 22 : 30}px "Space Grotesk", sans-serif`;
      ctx.fillText(String(landedCount).padStart(2, '0'), z.x, z.y + (W < 760 ? 22 : 30));
      ctx.restore();

      for (const c of cards) {
        if (c.landed) {
          c.landed += 0.04 * dt;
          continue;
        }
        if (c !== dragged) {
          // gentle drift + wander
          c.vx += Math.sin(t / 1800 + c.y * 0.01) * 0.006 * speed * dt;
          c.vy += Math.cos(t / 2100 + c.x * 0.01) * 0.006 * speed * dt;
          // cursor repulsion
          const dx = c.x - pointer.x, dy = c.y - pointer.y, d = Math.hypot(dx, dy);
          if (d < 150 && d > 0.1) { const f = (150 - d) / 150; c.vx += (dx / d) * f * 0.9; c.vy += (dy / d) * f * 0.9; }
          // keep the headline readable
          if (tr && c.x > tr.x - c.w / 2 && c.x < tr.x + tr.w + c.w / 2 && c.y > tr.y - c.h / 2 && c.y < tr.y + tr.h + c.h / 2) {
            if (W < 760) c.vy += 0.45; else { c.vx += 0.35; c.vy += c.y < tr.y + tr.h / 2 ? -0.05 : 0.05; }
          }
          c.x += c.vx * speed * dt * 0.8 + c.vx * 0.2; c.y += c.vy * speed * dt * 0.8 + c.vy * 0.2;
          c.vx *= 0.96; c.vy *= 0.96;
          if (c.x < c.w / 2) { c.x = c.w / 2; c.vx = Math.abs(c.vx); }
          if (c.x > W - c.w / 2) { c.x = W - c.w / 2; c.vx = -Math.abs(c.vx); }
          const top = W < 760 ? 140 : 130;
          if (c.y < c.h / 2 + top) { c.y = c.h / 2 + top; c.vy = Math.abs(c.vy); }
          if (c.y > H - c.h / 2) { c.y = H - c.h / 2; c.vy = -Math.abs(c.vy); }
          // landed in the offer zone?
          const dz = Math.hypot(c.x - z.x, c.y - z.y);
          if (c.thrown > 0) c.thrown -= dt;
          // idle cards politely orbit the zone instead of falling in; only thrown cards land
          if (c.thrown <= 0 && dz < z.r + 40 && dz > 0.1) { c.vx += ((c.x - z.x) / dz) * 0.4; c.vy += ((c.y - z.y) / dz) * 0.4; }
          if (c.thrown > 0 && dz < z.r) {
            c.landed = 0.01; landedCount += 1;
            setOffers(landedCount); setInOrbit(cards.filter((k) => !k.landed).length);
            burst(z.x, z.y);
          }
        }
        c.rot += (Math.max(-0.35, Math.min(0.35, c.vx * 0.05)) - c.rot) * 0.08;
      }

      for (const c of cards) {
        const scale = c.landed ? Math.max(0, 1 - c.landed) : 1;
        if (scale <= 0) continue;
        ctx.save();
        ctx.translate(c.landed ? z.x + (c.x - z.x) * scale : c.x, c.landed ? z.y + (c.y - z.y) * scale : c.y);
        ctx.rotate(c.rot); ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(27,21,48,0.9)';
        roundRect(-c.w / 2 + 4, -c.h / 2 + 5, c.w, c.h, 18); ctx.fill();
        ctx.fillStyle = c.color;
        roundRect(-c.w / 2, -c.h / 2, c.w, c.h, 18); ctx.fill();
        ctx.strokeStyle = '#1B1530'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#1B1530'; ctx.textAlign = 'left';
        const k = c.w / 168;
        ctx.font = `700 ${15 * k}px "Space Grotesk", sans-serif`;
        ctx.fillText(c.label, -c.w / 2 + 14 * k, -2 * k);
        ctx.font = `500 ${11 * k}px "JetBrains Mono", monospace`;
        ctx.fillText(c.sub.toUpperCase(), -c.w / 2 + 14 * k, 16 * k);
        ctx.restore();
      }
      cards = cards.filter((c) => c.landed < 1);

      for (const s of sparks) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 0.15 * dt; s.life -= 0.015 * dt;
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, 7, 4);
      }
      ctx.globalAlpha = 1;
      for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);

      raf = requestAnimationFrame(frame);
    };

    resize();
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section className="hero" aria-labelledby="hero-title">
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
      <div className="hud hud--tl">
        <span>PIPELINE TELEMETRY</span>
        <span className="hud__live">● LIVE</span>
      </div>
      <div className="hud hud--tr">
        <span>APPS IN ORBIT: {String(inOrbit).padStart(2, '0')}</span>
        <span>OFFERS LANDED: {String(offers).padStart(2, '0')}</span>
      </div>
      <div className="hud hud--bl">
        <span>DIRECTIONS:</span>
        <span>1. DRAG AN APPLICATION CARD</span>
        <span>2. FLING IT INTO THE OFFER ZONE</span>
      </div>
      <div className="hud hud--br">
        <span>2026 EDITION · CLONE NO.001</span>
      </div>

      <div className="hero__text" ref={textRef}>
        <span className="sticker sticker--lemon float">100+ applications? breathe.</span>
        <h1 id="hero-title" className="hero__title">
          <span className="line"><span>The job hunt,</span></span>
          <span className="line"><span>a little less</span></span>
          <span className="line"><span><em className="serif">painful</em>-ish.</span></span>
        </h1>
        <p className="hero__lede">
          One playful board for every application, interview and offer, with nudges when a company goes quiet. No more
          "wait, did I hear back from them?"
        </p>
        <div className="hero__cta">
          <Link
            to="/app"
            className="btn btn--grape magnetic"
            onClick={(e) => { e.preventDefault(); withTransition(() => navigate('/app')); }}
          >
            Try the demo board <span aria-hidden>→</span>
          </Link>
          <a href="#how" className="btn btn--ghost">See how it works</a>
        </div>
        <Mascot mood={offers > 0 ? 'party' : 'curious'} />
      </div>

      <a href="#how" className="scroll-cue" aria-label="Scroll to continue">
        <span className="scroll-cue__dot" />
        <span>SCROLL TO CONTINUE</span>
      </a>
    </section>
  );
}
