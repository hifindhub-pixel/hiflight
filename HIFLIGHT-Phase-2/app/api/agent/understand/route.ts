import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { allowed } from "@/lib/flight-agent";
import { extractWhen, parseSearch, type ParsedSearch } from "@/lib/parse-search";
import { matchPlace } from "@/lib/places";

// La loutre comprend une phrase libre et la transforme en filtres (aucune recherche ici).
// Utilise le quota gratuit Workers AI ; sans IA disponible, le client remplit les champs.
const MODEL = "@cf/zai-org/glm-4.7-flash";

type AIResult = { response?: unknown; choices?: { message?: { content?: string | null } }[] };
type AI = { run: (model: string, input: unknown) => Promise<AIResult> };

const clean = (value: unknown, max = 60) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// Envies et mots courants qui ressemblent à un nom de ville sans en être un.
const NOT_A_PLACE = new Set("soleil plage plages mer montagne neige ski chaud chaude froid calme fete fetes vacances sejour sejours escapade evasion tour monde europe afrique asie idee idees bon bons plan plans promo promos offre offres trop tres plus moins cher chere petit petite grand grande beau belle nuit nuits jour jours matin soir quelque part ailleurs loin pres rapide vite famille amis couple amoureux romantique lune miel".split(" "));

/** Destination citée sans mot de liaison (« Week-end Londres depuis Marseille ») : on ne la garde que si le lieu existe. */
async function looseDestination(leftover: string): Promise<string> {
  const pretty = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
  const find = async (part: string) => {
    if (await matchPlace(part, { exact: true })) return NOT_A_PLACE.has(part) ? "" : part;
    const words = part.split(" ").filter(Boolean).slice(0, 10);
    for (let len = Math.min(words.length - 1, 4); len >= 1; len--) {
      for (let i = 0; i + len <= words.length; i++) {
        const gram = words.slice(i, i + len).join(" ");
        if (gram.length < 4 || NOT_A_PLACE.has(gram)) continue;
        if (await matchPlace(gram, { exact: true })) return gram;
      }
    }
    // Faute de frappe (« Londre ») : seulement si le reste de la phrase est court et ne contient pas d'envie.
    if (part.length >= 5 && words.length <= 3 && !words.some((w) => NOT_A_PLACE.has(w)) && await matchPlace(part)) return part;
    return "";
  };
  const found = await Promise.all(leftover.split(/\s+(?:et|ou)\s+/).filter(Boolean).slice(0, 6).map(find));
  return found.filter(Boolean).map(pretty).join(", ");
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  if (!allowed(`u:${ip}`, 40)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
  let text = "";
  try { text = clean(((await request.json()) as { text?: string }).text, 240); } catch { /* corps invalide */ }
  if (text.length < 3) return NextResponse.json({ error: "Écris-moi ce que tu cherches." }, { status: 400 });
  const today = new Date().toISOString().slice(0, 10);
  // Voie rapide : les phrases courantes sont comprises sans IA (instantané, et la date précise est bien prise en compte).
  const extra: { dest_only?: string; rest?: string; leftover?: string; base?: Omit<ParsedSearch, "origin" | "destination" | "anywhere"> } = {};
  const quick = parseSearch(text, today, extra);
  if (quick) {
    if (quick.anywhere && extra.leftover) {
      const destination = await looseDestination(extra.leftover);
      if (destination) return NextResponse.json({ ...quick, destination, anywhere: false });
    }
    return NextResponse.json(quick);
  }
  // Salutations et bavardage : pas la peine de réveiller l'IA.
  if (/^\s*(?:bonjour|bonsoir|salut|coucou|hello|hey|merci|ca va|ça va|test|ok)\b[\s\S]{0,25}$/i.test(text) && !/vol|paris|depuis|vers/i.test(text)) return NextResponse.json({ error: "smalltalk" }, { status: 422 });
  // Seule la destination est donnée (« aller à Rome ») : on garde la destination, le client demandera le départ.
  if (extra.dest_only && extra.base) return NextResponse.json({ origin: "", destination: extra.dest_only.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase()), anywhere: false, ...extra.base });
  // Deux lieux côte à côte sans mot de liaison (« Toulouse Madrid direct », « Paris New York 15 janvier »).
  if (extra.rest && extra.base) {
    const pretty = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
    const ok = (o: string, d: string) => NextResponse.json({ origin: pretty(o), destination: pretty(d), anywhere: false, ...extra.base });
    // La destination peut être une liste : « Paris Londres ou Rome », « Lyon Alger et Oran »
    const dests = async (right: string, exact: boolean) => {
      const parts = right.split(/\s+(?:et|ou)\s+/).filter(Boolean);
      if (parts.length > 1) {
        const all = await Promise.all(parts.map((x) => matchPlace(x, { exact })));
        return all.every(Boolean) ? parts.join(", ") : "";
      }
      return (await matchPlace(right, { exact })) ? right : "";
    };
    const words = extra.rest.replace(/-/g, " ").split(" ").filter(Boolean);
    const trySplit = async (w: string[], exact: boolean) => {
      for (let i = 1; i < w.length; i++) {
        const left = w.slice(0, i).join(" "), right = w.slice(i).join(" ");
        const [a, b] = await Promise.all([matchPlace(left, { strictCity: true, exact }), dests(right, exact)]);
        if (a && b) return [left, b] as const;
      }
      return null;
    };
    if (words.length >= 2 && words.length <= 7) {
      const hit = await trySplit(words, false);
      if (hit) return ok(hit[0], hit[1]);
    }
    // Mots en trop autour des villes (« mon fils veut un billet Paris Oran ») : on cherche deux noms exacts côte à côte.
    if (words.length >= 3 && words.length <= 14) {
      for (let len = Math.min(words.length - 1, 7); len >= 2; len--) {
        for (let start = 0; start + len <= words.length; start++) {
          const hit = await trySplit(words.slice(start, start + len), true);
          if (hit) return ok(hit[0], hit[1]);
        }
      }
    }
    // Une seule ville citée : c'est le départ, destination libre (« Marseille demain »).
    if (words.length >= 1 && words.length <= 3) {
      const only = await matchPlace(extra.rest, { strictCity: true });
      if (only) return NextResponse.json({ origin: pretty(extra.rest), destination: "", anywhere: true, ...extra.base });
    }
    // Rien qui ressemble à un lieu (« 123456 », « xyzabc ») : inutile de solliciter l'IA, on répond tout de suite.
    if (!/\p{L}{3}/u.test(extra.rest)) return NextResponse.json({ error: "unknown" }, { status: 422 });
    const tokens = words.filter((w) => /\p{L}{3}/u.test(w)).slice(0, 12);
    const grams = [...tokens, ...tokens.slice(1).map((w, i) => `${tokens[i]} ${w}`)];
    const anyPlace = (await Promise.all(grams.map((g) => matchPlace(g, { exact: true })))).some(Boolean)
      || (await Promise.all(tokens.filter((w) => w.length >= 5).slice(0, 6).map((w) => matchPlace(w)))).some(Boolean);
    if (!anyPlace) return NextResponse.json({ error: "unknown" }, { status: 422 });
  }
  // L'IA est plus lente et limitée : 6 demandes par minute et par visiteur.
  if (!allowed(`ai:${ip}`, 6)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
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
    const when = extractWhen(text, today);
    return NextResponse.json({
      origin: clean(parsed.origin),
      destination,
      anywhere: !destination || parsed.anywhere === true,
      month: when.month || month,
      date: when.date,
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
