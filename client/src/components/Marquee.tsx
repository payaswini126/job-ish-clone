export default function Marquee({ items, tone = 'ink' }: { items: string[]; tone?: 'ink' | 'lemon' }) {
  const row = [...items, ...items];
  return (
    <div className={`marquee marquee--${tone}`} aria-hidden="true">
      <div className="marquee__track">
        {row.map((t, i) => (
          <span key={i} className="marquee__item">
            {t} <b>✺</b>
          </span>
        ))}
      </div>
    </div>
  );
}
