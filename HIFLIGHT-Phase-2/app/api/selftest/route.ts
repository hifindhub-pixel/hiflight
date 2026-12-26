// AUTOTEST D'ALTAÏR, site de test uniquement : ne jamais reporter en production.
/* eslint-disable */
import { NextRequest, NextResponse } from "next/server";
import * as U from "../agent/understand/route";
import { allowed, searchFlights } from "@/lib/flight-agent";
import { getIndex, matchPlace } from "@/lib/places";
import { REGIONS } from "@/lib/regions";
let ip = 0;
const ask = async (text: string, context?: any) => { const r = await U.POST(new NextRequest("http://x/", { method: "POST", body: JSON.stringify({ text, ...(context ? { context } : {}) }), headers: { "cf-connecting-ip": "t" + ip++ } })); return { s: r.status, ...((await r.json()) as any) } as any; };
const id = (x: any) => (!x ? "?" : x.kind === "country" ? "=" + x.countryCode : x.code);
const F:[string,any,(r:any)=>boolean][]=[
["et en mars ?",{},r=>r.follow&&r.month==="2027-03"&&!r.origin&&!r.destination],["plutôt direct",{},r=>r.follow&&r.stops===0],["direct seulement",{},r=>r.stops===0&&r.follow],["et depuis Lyon ?",{},r=>r.follow&&r.places.from?.code==="LYS"&&!r.destination],["depuis Paris",{},r=>r.follow&&r.places.from?.code==="PAR"],["plutôt Rome",{},r=>r.follow&&r.places.to[0]?.code==="ROM"&&!r.fresh],["et la Grèce ?",{},r=>r.follow&&r.places.to[0]?.countryCode==="GR"],["Thaïlande",{},r=>r.follow&&r.fresh&&r.places.to[0]?.countryCode==="TH"],["Lyon",{need:"origin"},r=>r.follow&&r.places.from?.code==="LYS"],["de Lyon",{need:"origin"},r=>r.places.from?.code==="LYS"],["je pars de Nantes",{need:"origin"},r=>r.places.from?.code==="NTE"],["Genève",{need:"origin"},r=>r.places.from?.code==="GVA"],["Nice",{need:"destination"},r=>r.places.to[0]?.code==="NCE"],
["moins de 200€",{},r=>r.follow&&r.max_price===200],["une semaine",{},r=>r.follow&&r.stay==="4-7"],["un week-end",{},r=>r.follow&&r.stay==="1-3"],["trop cher",{},r=>r.follow&&r.widen],["toutes les dates",{},r=>r.widen&&!r.anywhere],["peu importe la date",{},r=>r.widen&&!r.anywhere],["n'importe où",{},r=>r.follow&&r.anywhere],["le mois d'après",{},r=>r.follow&&r.shift===1],["du 10 au 17 mars",{},r=>r.follow&&r.date==="2027-03-10"&&r.stay==="6-8"],["ce week-end",{},r=>r.follow&&!!r.date],["on est 3",{},r=>r.follow&&r.pax==="3"],["et avec 2 enfants",{},r=>r.follow&&r.pax==="12"],["avec escale",{},r=>r.follow&&r.any_stops],["aller simple",{},r=>r.follow&&r.one_way],["Marseille Londres en février",{},r=>!r.follow&&r.places.from?.code==="MRS"&&r.places.to[0]?.code==="LON"],["vols pas chers depuis Lille en juin",{},r=>r.places.from?.code==="LIL"&&(r.anywhere||!r.follow)],["merci",{},r=>r.s===422],["Zorgblub",{},r=>!r.places?.to?.[0]&&!r.anywhere],["et Rome en mai pour 2 ?",{},r=>r.follow&&r.month==="2027-05"&&r.pax==="2"&&r.places.to[0]?.code==="ROM"],["et si on partait en juin",{},r=>r.follow&&r.month==="2027-06"],["sinon Barcelone ou Madrid depuis Lyon",{},r=>r.places.from?.code==="LYS"&&r.places.to.length===2],["plus tard",{},r=>r.shift===1],["Londres depuis Marseille",undefined,r=>!r.follow&&r.places.to[0]?.code==="LON"],["demain",{},r=>r.follow&&r.date==="2026-12-27"],["Et depuis Paris ?",{},r=>r.places.from?.code==="PAR"&&r.follow],["En février",{},r=>r.follow&&r.month==="2027-02"],["et sans escale moins de 100 euros",{},r=>r.stops===0&&r.max_price===100],["Une semaine",{},r=>r.stay==="4-7"],["finalement non, plutôt le Maroc",{},r=>r.follow&&r.places.to[0]?.countryCode==="MA"],["aller à Rome",{},r=>r.places.to[0]?.code==="ROM"]];
const O=["Marseille","Paris","Lyon","Nantes","Montpellier","Nice","Toulouse","Bordeaux","Lille","Strasbourg","Biarritz","Brest"];
const pre=["","","","vol ","vols ","un vol ","je veux ","je voudrais un vol ","billet ","billets d'avion ","week-end ","un week-end ","séjour ","vacances ","voyage ","escapade ","city trip ","trouve moi ","je cherche ","bonjour, ","salut je cherche ","pas cher ","vol pas cher ","le moins cher pour ","une semaine ","2 semaines ","aller-retour ","combien coûte ","on aimerait ","envie de ","direct ","vol direct "];
const tail=["",""," en février"," en fevrier"," en mars 2027"," le 14 février"," le 14/02"," cet été"," ce week-end"," demain"," pas cher"," direct"," sans escale"," moins de 300€"," max 500 euros"," pour 2 personnes"," aller simple"," aller-retour"," svp"," !"," ?"," en famille"," 10 jours"," pour une semaine"," du 10 au 17 mars"," fin mars"," début avril"," à Noël"," au printemps"," avec bagage"," budget 200"," vendredi prochain"," en août pas cher"];
const mark=["depuis","au départ de","départ","départ de","en partance de","à partir de","partant de"];
const mid=[" "," "," "," en février "," pas cher "," direct "," 2 semaines "," ce week-end "," en mars ",", "," le 3 mai "," aller-retour "];

const V = "Londres|Rome|New York|Bangkok|Alger|Oran|Marrakech|Rio de Janeiro|Le Caire|Los Angeles|Barcelone|Porto|Lisbonne|Istanbul|Dubaï|Athènes|Tokyo|Bali|La Réunion|Pointe-à-Pitre|Phuket|Palma de Majorque|Venise|Milan|Tunis|Djerba|Dakar|Montréal|Zanzibar|Tel Aviv|Abu Dhabi|Ho Chi Minh Ville|Buenos Aires|Mexico|Ténérife|Malaga|Copenhague|Berlin|Las Vegas|San Francisco|Le Cap|Kuala Lumpur|Saint-Denis de la Réunion|Punta Cana|Hawaï|Floride|Sicile|Sardaigne|Crète|Corse|Canaries|Madère".split("|");
const E = `Asie depuis Paris|PAR|=ID*
Week-end Europe depuis Lyon|LYS|=AL*
Maghreb depuis Marseille en mars|MRS|=DZ*
Paris Maghreb|PAR|=DZ*
Antilles depuis Paris en février|PAR|=AG*
aller aux Caraïbes depuis Paris|PAR|=GP*
vol Amérique du Sud depuis Paris|PAR|=AR*
Paris vers Asie du Sud-Est 3 semaines|PAR|=ID*
Afrique du Nord depuis Lyon|LYS|=DZ*
Moyen-Orient depuis Paris|PAR|=AE*
Panama depuis Paris|PAR|=PA
Liberia depuis Paris|PAR|=LR
Congo depuis Paris|PAR|=CG
RDC depuis Paris|PAR|=CD
Floride depuis Paris|PAR|MIA
Paris Hawaï|PAR|HNL
Californie depuis Lyon|LYS|LAX
Écosse depuis Marseille|MRS|EDI
Irlande du Nord depuis Paris|PAR|BFS
Thaïlande ou Vietnam depuis Paris|PAR|=TH,=VN
Rome ou Grèce depuis Lyon|LYS|ROM,=GR
Espagne, Portugal ou Italie depuis Marseille en mai|MRS|=ES,=PT,=IT
Londres et Dublin depuis Marseille|MRS|LON,DUB
depuis Marseille Thaïlande ou Bali|MRS|=TH,DPS
Lyon Maroc ou Tunisie|LYS|=MA,=TN
Tailande depuis Marseille|MRS|=TH
Allemange depuis Marseille|MRS|=DE
Marroc depuis Lyon|LYS|=MA
Londre depuis Marseille|MRS|LON
week end londres marseille fevrier|LON|MRS
marseille londres week end fevrier|MRS|LON
Barcelonne depuis Paris|PAR|BCN
Marakech depuis Paris|PAR|RAK
Istambul depuis Lyon|LYS|IST
Week-end à Londre depuis Marseille|MRS|LON
Londres depuis Marseille le week-end du 14 février|MRS|LON
Londres de Marseille en février|MRS|LON
Londres au départ Marseille|MRS|LON
Londres, au départ de Marseille, en février|MRS|LON
Londres (depuis Marseille) février|MRS|LON
LONDRES DEPUIS MARSEILLE EN FEVRIER|MRS|LON
londres depuis marseille ???|MRS|LON
Londres depuis Marseille svp|MRS|LON
Londres 2 jours depuis Marseille en février|MRS|LON
Londres pas cher en février depuis Marseille aller simple|MRS|LON
j'aimerais bien visiter Londres depuis Marseille|MRS|LON
on veut faire Londres depuis Marseille ce week-end|MRS|LON
une escapade Londres depuis Marseille|MRS|LON
City trip Londres depuis Marseille en février|MRS|LON
Trouve Londres depuis Marseille à moins de 100€|MRS|LON
le moins cher pour Londres depuis Marseille|MRS|LON
Saint-Valentin Venise depuis Paris|PAR|VCE
Nouvel an New York depuis Paris|PAR|NYC
Noël en Laponie depuis Paris|PAR|RVN
vacances d'été Grèce depuis Nantes|NTE|=GR
vacances scolaires février Maroc depuis Paris|PAR|=MA
Thaïlande en famille depuis Paris juillet|PAR|=TH
Thaïlande avec 2 enfants depuis Paris|PAR|=TH
depuis Marseille : Londres|MRS|LON
Départ : Marseille / Destination : Londres|MRS|LON
Marseille / Londres|MRS|LON
Marseille > Londres|MRS|LON
Marseille → Londres février|MRS|LON
Marseille-Londres février|MRS|LON
MRS LON février|MRS|LON
MRS-LHR|MRS|LON
Marseille->Bangkok 15/02|MRS|BKK
London from Marseille in February|MRS|LON
Thailand from Paris|PAR|=TH
flight to London from Marseille|MRS|LON
Londres desde Marsella|MRS|LON
vuelo a Londres desde Paris|PAR|LON
Zorgblub depuis Marseille|MRS|?
Atlantide depuis Paris en mars|PAR|?
Monaco depuis Paris|PAR|NCE
Andorre depuis Paris|PAR|BCN
Vatican depuis Paris|PAR|ROM
un week-end pas cher depuis Montpellier en mars|MPL|*
soleil depuis Lyon|LYS|*
partir au soleil depuis Lyon en mars|LYS|*
vols depuis Lille|LIL|*
vols pas trop chers depuis Lille|LIL|*
surprends moi depuis Paris|PAR|*
une destination sympa depuis Paris|PAR|*
n'importe où depuis Marseille|MRS|*
où partir depuis Lyon en mai|LYS|*
partir à la mer depuis Nantes|NTE|*
vols dernière minute depuis Paris|PAR|*
meilleures offres depuis Toulouse|TLS|*
un truc pas cher depuis Nice ce week-end|NCE|*
idée de voyage depuis Bordeaux en avril|BOD|*
week-end en amoureux depuis Paris|PAR|*
Belgique vers Maroc|?|=MA
Thaïlande|?|=TH
Londres depuis Marseille ou Nice|MRS|LON
Sud de l'Espagne depuis Paris|PAR|=ES
Corée du Sud depuis Paris|PAR|=KR
Corée du Nord depuis Paris|PAR|=KP
île Maurice depuis Paris|PAR|MRU
Ile de la Réunion depuis Lyon|LYS|RUN
Les Maldives depuis Paris|PAR|MLE
Aux États-Unis depuis Paris|PAR|=US
USA depuis Paris en juin|PAR|=US
Côte d'Ivoire depuis Paris|PAR|=CI
la Turquie depuis Strasbourg|SXB|=TR
l'Italie depuis Lille|LIL|=IT
Pays-Bas depuis Marseille|MRS|=NL
Nouvelle Zélande depuis Paris|PAR|=NZ
Mexique depuis Paris 2 semaines|PAR|=MX
Mexico depuis Paris|PAR|MEX
République Dominicaine depuis Paris|PAR|=DO
Dominique depuis Paris|PAR|=DM
Guinée depuis Paris|PAR|=GN
Guinée-Bissau depuis Paris|PAR|=GW
Niger depuis Paris|PAR|=NE
Nigeria depuis Paris|PAR|=NG
Géorgie depuis Paris|PAR|=GE
Inde depuis Paris|PAR|=IN
Oman depuis Paris|PAR|=OM
Mali depuis Paris|PAR|=ML
Malte depuis Paris|PAR|MLA~=MT
Cuba depuis Paris|PAR|=CU
Bali depuis Paris|PAR|DPS`.split("\n").map((l) => l.split("|"));
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export async function GET(req: NextRequest) {
  if (!allowed("selftest", 1200)) return NextResponse.json({ error: "attendre" }, { status: 429 });
  const q = req.nextUrl.searchParams, k = q.get("k"), from = Number(q.get("from")) || 0, n = Math.min(Number(q.get("n")) || 50, 1500);
  if (k === "page") return new NextResponse("<!doctype html><meta charset=utf-8><title>autotest</title><pre id=o style=\"white-space:pre-wrap\">...</pre><script>\nconst q=new URLSearchParams(location.search),what=q.get(\"what\"),par=+q.get(\"par\")||4,S={n:0,ok:0,dep:0,dir:0,vide:0,faux:0,ms:[],l:[],bad:[]};let i=+q.get(\"from\")||0,end=+q.get(\"to\")||238;\nconst show=d=>{S.ms.sort((a,b)=>a-b);o.textContent=(d?\"FINI \":\"en cours \")+JSON.stringify({n:S.n,ok:S.ok,voisin:S.dep,direct:S.dir,echecs:S.vide,faux:S.faux,mediane:S.ms[S.ms.length>>1],p95:S.ms[Math.floor(S.ms.length*.95)],max:S.ms[S.ms.length-1]})+\" \"+S.bad.slice(0,60).join(\" ## \")+(d?\" LISTE \"+S.l.join(\" | \"):\"\")};\nconst w=async()=>{while(i<end){const f=i++;const t=performance.now();try{const r=await fetch(\"/api/selftest/?k=\"+what+\"&from=\"+f+\"&n=\"+(q.get(\"n\")||1)+(q.get(\"o\")?\"&o=\"+q.get(\"o\"):\"\")).then(r=>r.json());if(what===\"prix\"){for(const x of r.out||[]){S.n++;S.ms.push(+x.match(/ ([0-9]+)ms/)[1]);if(/DIRECT/.test(x))S.dir++;else if(/VIDE/.test(x)){S.vide++;S.bad.push(x)}else S.ok++;if(/>/.test(x))S.dep++;if(/FAUX/.test(x)){S.faux++;S.bad.push(x)}S.l.push(x.replace(/ [0-9]+ms/,\"\"))}}else{S.n+=r.total;S.vide+=r.echecs;S.ms.push(performance.now()-t|0);S.bad.push(...r.bad)}}catch(e){S.bad.push(f+\" \"+e)}show();if(q.get(\"wait\"))await new Promise(r=>setTimeout(r,+q.get(\"wait\")))}};\nPromise.all(Array.from({length:par},w)).then(()=>show(1));</script>", { headers: { "content-type": "text/html; charset=utf-8" } });
  const idx = await getIndex(); const t0 = Date.now(); const bad: string[] = [];
  const countries = [...idx.served].map((c) => idx.byCountry.get(c)!).filter(Boolean).sort((a, b) => a.code.localeCompare(b.code));
  if (k === "conv") { for (const [t, c, ok] of F) { const r = await ask(t, c); if (!ok(r)) bad.push(t + " => " + JSON.stringify(r).slice(0, 260)); } return NextResponse.json({ total: F.length, bad }); }
  if (k === "pieges") { for (const [t, o, d] of E) { const r = await ask(t); const go = r.places?.from?.code || ""; const to = r.anywhere ? "*" : (r.places?.to || []).map(id).join(","); const okD = d.endsWith("*") && d.length > 1 ? to.includes(d.slice(1, 3)) : d.split("~").includes(to || "?"); if (!okD || (o !== "?" && go !== o)) bad.push(`${t} => ${go} ${to.slice(0, 40)} (attendu ${o} ${d})`); } return NextResponse.json({ total: E.length, bad }); }
  if (k === "phrases") {
    let seed = from + 1; const rnd = (m: number) => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % m; }; const pick = <T,>(a: T[]) => a[rnd(a.length)];
    const places = [...countries.map((c) => c.name), ...countries.map((c) => c.name), ...V, ...V, ...V, ...REGIONS.map((r) => r.name)];
    for (let i = 0; i < n; i++) {
      const d = pick(places), o = pick(O), f = rnd(6); let s = "";
      if (f <= 2) s = pick(pre) + d + pick(mid) + pick(mark) + " " + o + pick(tail);
      else if (f === 3) s = pick(pre) + o + pick([" ", " - ", " vers ", " > ", " → "]) + d + pick(tail);
      else if (f === 4) s = pick(pre) + pick(["depuis ", "au départ de "]) + o + pick([" vers ", " pour ", ", "]) + d + pick(tail);
      else s = pick(["", "je veux aller ", "partir ", "un week-end "]) + "à " + d + pick(mid) + pick(mark) + " " + o + pick(tail);
      const m = rnd(4); if (m === 1) s = plain(s); if (m === 2) s = plain(s).toLowerCase(); if (m === 3) s = s.toUpperCase();
      const w: any = await matchPlace(d), wo: any = await matchPlace(o); const r = await ask(s);
      const want = w.kind === "country" ? "=" + w.country.code : w.city.code, to = r.anywhere ? "*" : (r.places?.to || []).map(id).join(",");
      if (to !== want || r.places?.from?.code !== wo.city.code) bad.push(`${s} => ${r.s} ${r.places?.from?.code} ${to.slice(0, 30)} (attendu ${wo.city.code} ${want.slice(0, 20)})`);
    }
    return NextResponse.json({ total: n, echecs: bad.length, bad: bad.slice(0, 40), ms: Date.now() - t0 });
  }
  if (k === "prix") {
    const OR = (q.get("o") || "PAR,LYS,MRS,NCE,MPL,TLS").split(","); const out: string[] = [];
    await Promise.all(countries.slice(from, from + Math.min(n, 12)).map(async (c, i) => { const o = OR[(from + i) % OR.length]; const t = Date.now(); const r: any = await searchFlights({ origin: o, country: c.code }, "test"); const wrong = (r.offres || []).filter((x: any) => idx.byCode.get(x.destination)?.countryCode !== c.code).length; out.push(`${c.code} ${o}${r.depart ? ">" + r.depart.code : ""} ${r.offres ? `${r.offres.length}v ${r.offres[0].prix_eur}e` : r.weekends ? "DIRECT" : "VIDE"} ${Date.now() - t}ms${wrong ? " FAUX" + wrong : ""}`); }));
    return NextResponse.json({ pays: countries.length, out });
  }
  return NextResponse.json({ k: "conv pieges phrases prix" });
}
