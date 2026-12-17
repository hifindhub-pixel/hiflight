// Loutre mascotte HiFlight (dessin simple, remplaçable par l'image définitive).
export default function OtterIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Loutre HiFlight" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="23" r="4.2" fill="#6b4328" />
      <circle cx="53" cy="23" r="4.2" fill="#6b4328" />
      <ellipse cx="32" cy="32" rx="26" ry="22" fill="#7a4d2e" />
      <ellipse cx="32" cy="16" rx="14" ry="6" fill="#8d5c39" opacity=".7" />
      <ellipse cx="32" cy="41" rx="20" ry="14" fill="#e9d3b2" />
      <ellipse cx="32" cy="46" rx="11" ry="7" fill="#f6e8d0" />
      <circle cx="22" cy="28" r="3.3" fill="#1b1b1b" />
      <circle cx="42" cy="28" r="3.3" fill="#1b1b1b" />
      <circle cx="23.1" cy="26.9" r="1.2" fill="#fff" />
      <circle cx="43.1" cy="26.9" r="1.2" fill="#fff" />
      <path d="M26 36q6-4 12 0q-1 6-6 6t-6-6z" fill="#2a1a12" />
      <path d="M32 42v3.5M27 47q5 3.4 10 0" stroke="#2a1a12" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      <g stroke="#2a1a12" strokeWidth=".9" strokeLinecap="round" opacity=".55"><path d="M16 41l-9-2M16 44l-9 1M48 41l9-2M48 44l9 1" /></g>
      <path d="M12 54q20 11 40 0l2.5 5.5q-22.5 11-45 0z" fill="#ff6b6b" />
    </svg>
  );
}
