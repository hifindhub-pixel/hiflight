import type { Metadata } from "next";
import Favorites from "./Favorites";

export const metadata: Metadata = { title: { absolute: "Mes vols favoris | HiFlight" }, robots: { index: false, follow: false } };

export default function Page() {
  return <main><Favorites /></main>;
}
