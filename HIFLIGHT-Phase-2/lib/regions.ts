// Pays, régions et villes principales : ce que les listes officielles ne disent pas.

/** Régions du monde → codes pays. « Asie depuis Paris » cherche dans tous ces pays. */
const R = {
  europe: "AL AT BA BE BG CH CY CZ DE DK EE ES FI GB GR HR HU IE IS IT LT LU LV MD ME MK MT NL NO PL PT RO RS SE SI SK XK FO GI GG JE IM",
  asie: "AF AM AZ BD BN BT CN GE HK ID IN JP KG KH KR KZ LA LK MM MN MO MV MY NP PH PK SG TH TJ TL TM TW UZ VN",
  asieSE: "BN ID KH LA MM MY PH SG TH TL VN",
  afrique: "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW",
  afriqueO: "BF BJ CI CV GH GM GN GW LR ML MR NE NG SL SN TG",
  afriqueE: "BI DJ ER ET KE KM MG MU RE RW SC SO TZ UG YT",
  maghreb: "DZ LY MA MR TN",
  mo: "AE BH EG IL IQ IR JO KW LB OM QA SA SY TR YE",
  golfe: "AE BH KW OM QA SA",
  ameriqueN: "CA MX US",
  ameriqueS: "AR BO BR CL CO EC GF GY PE PY SR UY VE",
  ameriqueC: "BZ CR GT HN NI PA SV",
  caraibes: "AG AI AW BB BL BQ BS CU CW DM DO GD GP HT JM KN KY LC MF MQ MS PR SX TC TT VC VG VI",
  scandinavie: "DK FI IS NO SE",
  balkans: "AL BA BG GR HR ME MK RO RS SI XK",
  baltes: "EE LT LV",
  oceanie: "AU CK FJ FM GU KI MH NC NF NR NU NZ PF PG PW SB TO TV VU WF WS",
  outremer: "GF GP MF MQ NC PF PM RE WF YT BL",
  oceanIndien: "KM MG MU MV RE SC YT",
} as const;
export const REGIONS: { name: string; codes: string; keys: string[] }[] = [
  { name: "Europe", codes: R.europe, keys: ["europe"] },
  { name: "Asie", codes: R.asie, keys: ["asie", "asia"] },
  { name: "Asie du Sud-Est", codes: R.asieSE, keys: ["asie du sud est", "asie du sud", "southeast asia", "south east asia"] },
  { name: "Afrique", codes: R.afrique, keys: ["afrique", "africa"] },
  { name: "Afrique de l'Ouest", codes: R.afriqueO, keys: ["afrique de l'ouest", "afrique occidentale", "west africa"] },
  { name: "Afrique de l'Est", codes: R.afriqueE, keys: ["afrique de l'est", "afrique orientale", "east africa"] },
  { name: "Maghreb", codes: R.maghreb, keys: ["maghreb", "afrique du nord", "north africa"] },
  { name: "Moyen-Orient", codes: R.mo, keys: ["moyen orient", "proche orient", "middle east"] },
  { name: "Pays du Golfe", codes: R.golfe, keys: ["golfe", "pays du golfe", "golfe persique"] },
  { name: "Amérique du Nord", codes: R.ameriqueN, keys: ["amerique du nord", "north america"] },
  { name: "Amérique du Sud", codes: R.ameriqueS, keys: ["amerique du sud", "south america"] },
  { name: "Amérique latine", codes: `${R.ameriqueS} ${R.ameriqueC} MX CU DO`, keys: ["amerique latine", "latin america"] },
  { name: "Amérique centrale", codes: R.ameriqueC, keys: ["amerique centrale", "central america"] },
  { name: "Caraïbes", codes: R.caraibes, keys: ["caraibes", "caraibe", "les caraibes", "caribbean", "antilles"] },
  { name: "Scandinavie", codes: R.scandinavie, keys: ["scandinavie", "pays nordiques", "scandinavia"] },
  { name: "Balkans", codes: R.balkans, keys: ["balkans", "les balkans"] },
  { name: "Pays baltes", codes: R.baltes, keys: ["pays baltes", "baltique"] },
  { name: "Océanie", codes: R.oceanie, keys: ["oceanie", "pacifique", "oceania"] },
  { name: "Outre-mer", codes: R.outremer, keys: ["outre mer", "dom tom", "dom", "antilles francaises"] },
  { name: "Océan Indien", codes: R.oceanIndien, keys: ["ocean indien", "iles de l'ocean indien"] },
];

/** Noms officiels trop longs ou trompeurs dans les listes de villes → nom que les voyageurs emploient. */
export const COUNTRY_NAMES: Record<string, string> = {
  GP: "Guadeloupe", PS: "Palestine", VA: "Vatican", FM: "Micronésie", BN: "Brunei", SH: "Sainte-Hélène", SX: "Saint-Martin (partie néerlandaise)", MF: "Saint-Martin (partie française)",
  SV: "Salvador", CD: "Congo (RDC)", CG: "Congo (Brazzaville)", CZ: "Tchéquie", SZ: "Eswatini", BQ: "Bonaire", GF: "Guyane", PF: "Polynésie française", VC: "Saint-Vincent-et-les-Grenadines", NY: "Chypre du Nord",
};
/** Autres façons d'écrire un pays. */
export const COUNTRY_KEYS: Record<string, string[]> = {
  US: ["usa", "us", "etats unis", "etat unis", "etats unis d'amerique", "les states", "united states", "united states of america", "amerique", "america"],
  GB: ["uk", "angleterre", "england", "grande bretagne", "great britain", "royaume uni"], CD: ["rdc", "rd congo", "congo kinshasa", "congo rdc", "zaire", "republique democratique du congo"],
  CG: ["congo", "congo brazzaville", "republique du congo", "congo brazza"], KR: ["coree", "coree du sud", "south korea", "korea"], KP: ["coree du nord", "north korea"],
  CI: ["cote d'ivoire", "cote d ivoire", "cote divoire", "ivory coast", "rci"], AE: ["emirats", "emirats arabes unis", "les emirats", "eau", "uae"], NL: ["hollande", "pays bas", "holland"],
  CZ: ["tchequie", "republique tcheque", "czechia"], MM: ["birmanie", "myanmar", "burma"], TR: ["turquie", "turkey", "turkiye"], SA: ["arabie saoudite", "arabie", "saudi arabia", "ksa"],
  SZ: ["swaziland", "eswatini"], TL: ["timor", "timor oriental", "timor leste"], ST: ["sao tome", "sao tome et principe", "sao tome e principe"], TT: ["trinite et tobago", "trinidad et tobago", "trinidad", "trinite", "trinidad and tobago"],
  AG: ["antigua", "antigua et barbuda", "barbuda"], KN: ["saint kitts", "saint kitts et nevis", "saint christophe et nieves", "nevis"], VC: ["saint vincent", "saint vincent et les grenadines", "grenadines"],
  PM: ["saint pierre et miquelon"], TC: ["iles turques et caiques", "turks et caicos", "turques et caiques", "turks and caicos", "turks & caicos"], WF: ["wallis et futuna"], SJ: ["svalbard", "spitzberg"],
  BA: ["bosnie", "bosnie herzegovine", "bosnie et herzegovine"], PG: ["papouasie", "papouasie nouvelle guinee"], BN: ["brunei", "brunei darussalam"], FM: ["micronesie"], MK: ["macedoine", "macedoine du nord"],
  VN: ["vietnam", "viet nam"], CF: ["centrafrique", "republique centrafricaine", "rca"], GN: ["guinee", "guinee conakry"], GW: ["guinee bissau"], GQ: ["guinee equatoriale"], LK: ["sri lanka", "ceylan", "srilanka"],
  CV: ["cap vert", "cabo verde"], PS: ["palestine", "cisjordanie"], VA: ["vatican", "cite du vatican"], GP: ["parc national de la guadeloupe"], BY: ["bielorussie", "belarus"], MD: ["moldavie", "moldova"],
  RU: ["russie", "federation de russie"], SY: ["syrie"], LA: ["laos"], IR: ["iran", "perse"], TZ: ["tanzanie"], KW: ["koweit"], KG: ["kirghizistan", "kirghizstan", "kirghizie"], SS: ["soudan du sud"], SV: ["salvador", "el salvador", "le salvador"],
  PR: ["porto rico", "puerto rico"], DO: ["republique dominicaine", "rep dominicaine", "rep dom", "saint domingue"], DM: ["dominique"], SH: ["sainte helene"], VI: ["iles vierges americaines", "iles vierges des etats unis"], VG: ["iles vierges britanniques", "iles vierges"],
  BQ: ["bonaire", "pays bas caribeens", "bonaire saint eustache et saba"], XK: ["kosovo"], FO: ["iles feroe", "feroe"], FK: ["malouines", "iles malouines"], KY: ["iles caimans", "caimans"], MH: ["iles marshall"], SB: ["iles salomon", "salomon"],
  CK: ["iles cook"], GE: ["georgie"], IE: ["irlande", "eire", "irlande du sud"], ZA: ["afrique du sud", "south africa"], NZ: ["nouvelle zelande"], BH: ["bahrein"], LY: ["libye"], PW: ["palaos", "palau"], MN: ["mongolie"], TW: ["taiwan", "formose"], IM: ["ile de man"],
};

/** Pays sans aéroport de ligne → aéroport que l'on utilise en pratique. */
export const NO_AIRPORT: Record<string, string> = { AD: "BCN", MC: "NCE", SM: "BLQ", VA: "ROM", LI: "ZRH", PS: "AMM", BL: "SXM", PN: "PPT", TK: "APW" };

/** Villes principales d'un pays, la plus demandée d'abord (sinon l'ordre serait alphabétique). */
const M = `AE DXB AUH SHJ|AF KBL|AG ANU|AI AXA|AL TIA|AM EVN|AO LAD|AR BUE COR MDZ IGR USH BRC|AS PPG|AT VIE SZG INN|AU SYD MEL BNE PER ADL CNS|AW AUA|AZ BAK|BA SJJ TZL OMO|BB BGI|BD DAC|BE BRU CRL|BF OUA|BG SOF VAR BOJ|BH BAH|BI BJM|BJ COO|BM BDA|BN BWN|BO LPB SRZ|BQ BON|BR RIO SAO SSA REC FOR BSB|BS NAS|BT PBH|BW GBE|BY MSQ|BZ BZE|CA YMQ YTO YVR YQB YYC YOW|CC CCK|CD FIH FBM|CF BGF|CG BZV PNR|CH GVA ZRH EAP|CI ABJ|CK RAR|CL SCL|CM DLA YAO|CN BJS SHA CAN CTU SZX|CO BOG MDE CTG CLO|CR SJO LIR|CU HAV VRA HOG|CV RAI SID BVC|CW CUR|CX XCH|CY LCA PFO|CZ PRG|DE BER MUC FRA HAM DUS CGN|DJ JIB|DK CPH BLL|DM DOM|DO PUJ SDQ POP|DZ ALG ORN CZL AAE BJA TLM QSF|EC UIO GYE|EE TLL|EG CAI HRG SSH LXR RMF|EH EUN VIL|ER ASM|ES BCN MAD AGP PMI SVQ VLC ALC|ET ADD|FI HEL RVN|FJ NAN SUV|FK PSY MPN|FM PNI TKK|FO FAE|FR PAR NCE LYS MRS TLS BOD NTE|GA LBV|GB LON EDI MAN BRS LPL|GD GND|GE TBS BUS KUT|GF CAY|GG GCI|GH ACC|GI GIB|GL GOH SFJ|GM BJL|GN CKY|GP PTP|GQ SSG|GR ATH HER JTR SKG RHO CFU JMK|GT GUA|GU GUM|GW OXB|GY GEO|HK HKG|HN SAP TGU RTB|HR SPU DBV ZAG ZAD|HT PAP|HU BUD|ID DPS JKT|IE DUB ORK SNN|IL TLV|IM IOM|IN DEL BOM BLR MAA GOI COK|IQ BGW EBL|IR THR|IS REK|IT ROM MIL VCE NAP PMO CTA BLQ|JE JER|JM MBJ KIN|JO AMM AQJ|JP TYO OSA FUK CTS|KE NBO MBA|KG FRU|KH PNH SAI REP|KI TRW|KM HAH|KN SKB|KP FNJ|KR SEL PUS CJU|KW KWI|KY GCM|KZ ALA NQZ|LA VTE LPQ|LB BEY|LC UVF SLU|LK CMB|LR MLW|LS MSU|LT VNO KUN|LU LUX|LV RIX|LY TIP BEN MJI|MA RAK CAS CMN FEZ TNG AGA RBA NDR OUD|MD RMO KIV|ME TGD TIV|MF SFG|MG TNR NOS|MH MAJ|MK SKP|ML BKO|MM RGN|MN ULN UBN|MO MFM|MP SPN|MQ FDF|MR NKC|MS MNI|MT MLA|MU MRU|MV MLE|MW LLW|MX MEX CUN GDL|MY KUL LGK PEN BKI|MZ MPM|NA WDH|NC NOU|NE NIM|NF NLK|NG LOS ABV|NI MGA|NL AMS EIN|NO OSL BGO TOS|NP KTM|NR INU|NU IUE|NZ AKL CHC WLG ZQN|OM MCT SLL|PA PTY|PE LIM CUZ|PF PPT BOB|PG POM|PH MNL CEB|PK KHI LHE ISB|PL WAW KRK GDN|PM FSP|PR SJU|PT LIS OPO FAO FNC PDL|PW ROR|PY ASU|QA DOH|RE RUN|RO BUH CLJ|RS BEG|RU MOW LED|RW KGL|SA JED MED RUH|SB HIR|SC SEZ|SD KRT PZU|SE STO GOT|SG SIN|SH HLE|SI LJU|SJ LYR|SK BTS|SL FNA|SN DSS DKR ZIG|SO MGQ|SR PBM|SS JUB|ST TMS|SV SAL|SX SXM|SY DAM ALP|SZ SHO MTS|TC PLS|TD NDJ|TG LFW|TH BKK HKT USM CNX KBV|TJ DYU|TL DIL|TM ASB|TN TUN DJE MIR NBE SFA|TO TBU|TR IST AYT IZM ANK BJV DLM|TT POS|TV FUN|TW TPE|TZ DAR ZNZ JRO|UA IEV|UG EBB|US NYC LAX MIA SFO LAS CHI WAS ORL|UY MVD|UZ TAS SKD|VC SVD|VE CCS|VG EIS|VI STT STX|VN SGN HAN DAD PQC|VU VLI|WF WLS|WS APW|XK PRN|YE ADE SAH|YT DZA|ZA CPT JNB DUR|ZM LUN LVI|ZW HRE VFA`;
export const MAIN_CITIES: Record<string, string[]> = Object.fromEntries(M.split("|").map((x) => { const [k, ...v] = x.split(" "); return [k, v]; }));
