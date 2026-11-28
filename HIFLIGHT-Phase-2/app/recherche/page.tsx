import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import FlightResults from "@/components/FlightResults";
import { isDuffelEngine } from "@/lib/flight-engine";

export const metadata: Metadata = { title: "Résultats de vols", robots: { index: false, follow: false } };

export default function SearchResultsPage() {
  if (!isDuffelEngine) notFound();
  return <Suspense fallback={<main style={{ minHeight: "100vh", background: "#07162f" }} />}><FlightResults /></Suspense>;
}
