import { NextRequest, NextResponse } from "next/server";
import { allowed, searchFlights } from "@/lib/flight-agent";

export async function GET(request: NextRequest) {
  if (!allowed(request.headers.get("cf-connecting-ip") || "local", 20)) return NextResponse.json({ error: "Trop de recherches, réessayez dans une minute." }, { status: 429 });
  const q = request.nextUrl.searchParams;
  try {
    const result = await searchFlights({
      origin: q.get("origin") || "",
      destination: q.get("destination") || undefined,
      month: q.get("month") || undefined,
      direct: q.get("direct") === "true",
      one_way: q.get("oneWay") === "true",
    }, q.get("source") === "app" ? "app" : "site");
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Tarifs momentanément indisponibles." }, { status: 502 });
  }
}
