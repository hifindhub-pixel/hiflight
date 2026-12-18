import type { Metadata } from "next";
import FavoritesPrototype from "./FavoritesPrototype";

export const metadata: Metadata = { title: "Mes favoris (test)", robots: { index: false, follow: false } };

export default function Page() {
  return <main><FavoritesPrototype /></main>;
}
