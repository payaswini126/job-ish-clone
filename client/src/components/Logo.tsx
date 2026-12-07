export default function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="6" y="18" width="52" height="38" rx="12" fill="#7C5CFF" />
      <rect x="22" y="8" width="20" height="14" rx="6" fill="none" stroke="#1B1530" strokeWidth="5" />
      <circle cx="24" cy="36" r="7" fill="#fff" />
      <circle cx="40" cy="36" r="7" fill="#fff" />
      <circle cx="25" cy="37" r="3" fill="#1B1530" />
      <circle cx="41" cy="37" r="3" fill="#1B1530" />
    </svg>
  );
}
