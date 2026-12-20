import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { allowed } from "@/lib/flight-agent";
import { parseSearch } from "@/lib/parse-search";

// La loutre comprend une phrase libre et la transforme en filtres (aucune recherche ici).
// Utilise le quota gratuit Workers AI ; sans IA disponible, le client remplit les champs.
const MODEL = "@cf/zai-org/glm-4.7-flash";

type AIResult = { response?: unknown; choices?: { message?: { content?: string | null } }[] };
type AI = { run: (model: string, input: unknown) => Promise<AIResult> };

const clean = (value: unknown, max = 60) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(request: NextRequest) {
  if (!allowed(`ai:${request.headers.get("cf-connecting-ip") || "local"}`, 6)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
  let text = "";
  try { text = clean(((await request.json()) as { text?: string }).text, 240); } catch { /* corps invalide */ }
  if (text.length < 3) return NextResponse.json({ error: "Écris-moi ce que tu cherches." }, { status: 400 });
  const today = new Date().toISOString().slice(0, 10);
  // Voie rapide : les phrases courantes sont comprises sans IA (instantané, et la date précise est bien prise en compte).
  const quick = parseSearch(text, today);
  if (quick) return NextResponse.json(quick);
  try {
    const ai = (getCloudflareContext().env as unknown as { AI?: AI }).AI;
    if (!ai) throw new Error("no-ai");
    const messages = [
      { role: "system", content: `Tu extrais des critères de recherche de vol d'une phrase en français. Nous sommes le ${today}. Réponds uniquement par un objet JSON avec ces clés : "origin" (ville de départ, texte ou null), "destination" (ville ou pays d'arrivée, texte ou null), "anywhere" (true si le client veut partir n'importe où ou n'a pas de destination), "month" (AAAA-MM du prochain mois cité, ou null), "stops" (0 si vol direct demandé, 1 si une escale maximum, sinon null), "max_price" (budget maximum en euros, nombre ou null), "stay" ("1-3" pour un week-end, "4-7" pour une semaine, "8-15" pour deux semaines, sinon null), "weekend" (true si départ le week-end demandé). Ne rien inventer. Réponds tout de suite, sans réfléchir à voix haute.` },
      { role: "user", content: text },
    ];
    // Ce modèle « réfléchit » avant de répondre : on lui laisse de la marge et on réessaie une fois si la réponse est vide.
    let parsed: Record<string, unknown> | null = null;
    for (let attempt = 0; attempt < 2 && !parsed; attempt++) {
      const result = await ai.run(MODEL, { messages, max_tokens: 2500, temperature: 0 });
      const raw = result.response ?? result.choices?.[0]?.message?.content;
      if (raw && typeof raw === "object") { parsed = raw as Record<string, unknown>; break; }
      if (typeof raw === "string") {
        const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
        if (start >= 0 && end > start) { try { parsed = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>; } catch { /* nouvelle tentative */ } }
      }
    }
    if (!parsed) throw new Error("empty");
    let month = typeof parsed.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(parsed.month) ? parsed.month : "";
    if (month && month < today.slice(0, 7)) month = `${Number(month.slice(0, 4)) + 1}${month.slice(4)}`;
    const price = Number(parsed.max_price);
    const stay = ["1-3", "4-7", "8-15"].includes(String(parsed.stay)) ? String(parsed.stay) : "";
    const destination = clean(parsed.destination);
    return NextResponse.json({
      origin: clean(parsed.origin),
      destination,
      anywhere: !destination || parsed.anywhere === true,
      month,
      date: "",
      stops: parsed.stops === 0 || parsed.stops === 1 ? parsed.stops : null,
      max_price: price > 0 && price <= 10000 ? Math.round(price) : null,
      stay,
      weekend: parsed.weekend === true,
    });
  } catch (error) {
    // Détail visible seulement pour la mise au point de la version de test.
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
