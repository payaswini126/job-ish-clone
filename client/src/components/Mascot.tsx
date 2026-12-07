import { useEffect, useRef } from 'react';

/** "Brief", a googly-eyed briefcase whose pupils follow the cursor. */
export default function Mascot({ mood = 'curious', size = 92 }: { mood?: 'curious' | 'party' | 'worried'; size?: number }) {
  const ref = useRef<SVGSVGElement | null>(null);
  const pupils = useRef<SVGCircleElement[]>([]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const svg = ref.current;
      if (!svg) return;
      const r = svg.getBoundingClientRect();
      pupils.current.forEach((p, i) => {
        const cx = r.left + r.width * (i === 0 ? 0.36 : 0.64);
        const cy = r.top + r.height * 0.56;
        const a = Math.atan2(e.clientY - cy, e.clientX - cx);
        const d = Math.min(4, Math.hypot(e.clientX - cx, e.clientY - cy) / 40);
        p.setAttribute('transform', `translate(${Math.cos(a) * d} ${Math.sin(a) * d})`);
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const mouth =
    mood === 'party' ? 'M40 78 Q50 90 60 78 Z' : mood === 'worried' ? 'M42 84 Q50 78 58 84' : 'M43 80 Q50 86 57 80';

  return (
    <svg ref={ref} className={`mascot mascot--${mood}`} width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Brief, the Hire-ish mascot">
      <rect x="34" y="10" width="32" height="22" rx="9" fill="none" stroke="#1B1530" strokeWidth="6" />
      <rect x="8" y="26" width="84" height="66" rx="20" fill="#7C5CFF" stroke="#1B1530" strokeWidth="3" />
      <rect x="8" y="50" width="84" height="6" fill="#1B1530" opacity="0.18" />
      <circle cx="36" cy="56" r="11" fill="#fff" stroke="#1B1530" strokeWidth="2.5" />
      <circle cx="64" cy="56" r="11" fill="#fff" stroke="#1B1530" strokeWidth="2.5" />
      <circle ref={(el) => { if (el) pupils.current[0] = el; }} cx="36" cy="56" r="4.5" fill="#1B1530" />
      <circle ref={(el) => { if (el) pupils.current[1] = el; }} cx="64" cy="56" r="4.5" fill="#1B1530" />
      <path d={mouth} fill={mood === 'party' ? '#FF8A3D' : 'none'} stroke="#1B1530" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="74" r="5" fill="#FF9FCB" opacity="0.8" />
      <circle cx="76" cy="74" r="5" fill="#FF9FCB" opacity="0.8" />
    </svg>
  );
}
