"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { cityPhotos } from "@/lib/city-photos";
import { cityPhotoFallback } from "@/lib/city-photo-fallback";

const FALLBACK_GRADIENT = "linear-gradient(135deg, #1f4f9c, #07162f)";

/** Photo d'une ville : celle choisie à la main si elle existe, sinon la photo de secours, sinon null. */
export function useCityPhoto(code: string, name: string) {
  const curated = cityPhotos[code];
  const [fallback, setFallback] = useState<string | null>(null);
  useEffect(() => {
    if (curated) return;
    let alive = true;
    void cityPhotoFallback(code, name).then((url) => { if (alive) setFallback(url); });
    return () => { alive = false; };
  }, [code, name, curated]);
  return curated || fallback;
}

/** Fond de la photo, avec un dégradé bleu tant que (ou si) aucune photo n'est disponible. */
export function cityPhotoStyle(photo: string | null): CSSProperties | undefined {
  return photo ? { backgroundImage: `url(${photo}), ${FALLBACK_GRADIENT}` } : undefined;
}
