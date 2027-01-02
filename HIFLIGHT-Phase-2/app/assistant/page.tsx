import type { Metadata } from "next";
import Chat from "./Chat";

export const metadata: Metadata = { title: { absolute: "Trouver un vol | HiFlight" }, robots: { index: false, follow: false } };

export default function Page() {
  return <main><Chat /></main>;
}
