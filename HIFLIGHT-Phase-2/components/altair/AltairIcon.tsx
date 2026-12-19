// Mascotte HiFlight : l'aigle aviateur (tête, pour la bulle et l'en-tête du panneau).
/* eslint-disable-next-line @next/next/no-img-element */
export default function AltairIcon({ size = 56 }: { size?: number }) {
  return <img src="/hiflight-mascotte-tete.webp" width={size} height={size} alt="Mascotte HiFlight" style={{ objectFit: "contain", display: "block" }} />;
}
