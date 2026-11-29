import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BookingFlow from "@/components/BookingFlow";
import { isDuffelEngine } from "@/lib/flight-engine";

export const metadata: Metadata = { title: "Réservation de test", robots: { index: false, follow: false } };

export default function BookingPage() {
  if (!isDuffelEngine) notFound();
  return <Suspense fallback={<main style={{ minHeight: "100vh", background: "#07162f" }} />}><BookingFlow /></Suspense>;
}
