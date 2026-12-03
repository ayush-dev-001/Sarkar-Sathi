// Deterministic tools over the curated knowledge base.
// The LLM never decides facts: fees, documents, steps and eligibility come only from here.
import kbJson from "../data/knowledge_base.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KB: any = kbJson;
const S = KB.schemes;

export type ServiceId = "passport" | "ayushman" | "pm_kisan";
type Args = Record<string, any>;
type Ask = { field: string; ask_hi: string; ask_en: string };

const SVC: Record<ServiceId, any> = {
  passport: S.passport,
  ayushman: S.ayushman_bharat_pmjay,
  pm_kisan: S.pm_kisan,
};

const ASK: Record<string, Omit<Ask, "field">> = {
  is_indian_citizen: { ask_hi: "Kya aap Bharat ke nagrik hain?", ask_en: "Are you an Indian citizen?" },
  age: { ask_hi: "Jiske liye apply karna hai, unki umar kitni hai?", ask_en: "How old is the person applying?" },
  state: { ask_hi: "Aap kis state mein rehte hain?", ask_en: "Which state do you live in?" },
  lost_or_damaged: { ask_hi: "Kya purana passport kho gaya, chori hua ya kharab ho gaya hai?", ask_en: "Is this to replace a lost, stolen or damaged passport?" },
  owns_cultivable_land_in_own_name: { ask_hi: "Kya kheti ki zameen aapke apne naam par record mein hai?", ask_en: "Is the farm land recorded in your own name?" },
  family_govt_employee_non_class4: { ask_hi: "Kya parivar mein (pati, patni, nabalig bachche) koi sarkari naukri mein hai ya retired hai? Class 4 / Group D ko chhod kar.", ask_en: "Is anyone in your family (husband, wife, minor children) a serving or retired government employee, other than Class IV / Group D?" },
  family_pension_10k_plus_non_class4: { ask_hi: "Kya parivar mein kisi ko 10,000 rupaye ya usse zyada mahine ki pension milti hai?", ask_en: "Does anyone in the family get a monthly pension of Rs 10,000 or more?" },
  family_paid_income_tax_last_year: { ask_hi: "Kya parivar mein kisi ne pichhle saal income tax bhara tha?", ask_en: "Did anyone in the family pay income tax last year?" },
  family_practising_professional: { ask_hi: "Kya parivar mein koi doctor, engineer, vakeel, CA ya architect practice karta hai?", ask_en: "Is anyone in the family a practising doctor, engineer, lawyer, CA or architect?" },
  family_constitutional_or_political_post: { ask_hi: "Kya parivar mein koi MP, MLA, mantri, mayor ya kisi sanvaidhanik pad par hai ya tha?", ask_en: "Has anyone in the family been an MP, MLA, minister, mayor or held a constitutional post?" },
  land_held_by_institution: { ask_hi: "Kya zameen kisi trust, company ya sanstha ke naam par hai?", ask_en: "Is the land held by a trust, company or institution?" },
};
const ask = (field: string): Ask => ({ field, ...ASK[field] });
const has = (a: Args, k: string) => a[k] !== undefined && a[k] !== null && a[k] !== "";
const isPunjab = (s?: string) => !!s && /punjab|panjab|पंजाब|ਪੰਜਾਬ|పంజాబ్|^\s*pb\s*$/i.test(String(s));

function svc(id: string): any {
  const s = SVC[id as ServiceId];
  if (!s) throw new Error(`Unknown service_id "${id}". Use passport, ayushman or pm_kisan.`);
  return s;
}

const RULE_NOTE =
  "Status 'official' = say plainly. 'news_confirmed' or 'user_research' = say it and add 'official site par confirm karein'. 'third_party' = only as a lead, ask the user to call and confirm.";

/* ---------------- check_eligibility ---------------- */

export function checkEligibility(a: Args) {
  const id = a.service_id as ServiceId;
  const s = svc(id);

  if (id === "passport") {
    if (!has(a, "is_indian_citizen")) return { service_id: id, result: "need_more_info", missing: [ask("is_indian_citizen")] };
    if (a.is_indian_citizen === false)
      return { service_id: id, result: "no", reasons: ["Indian passport sirf Bharat ke nagrikon ke liye hai."], status: "user_research" };
    const notes: string[] = [];
    const missing: Ask[] = [];
    if (!has(a, "age")) missing.push(ask("age"));
    if (has(a, "age") && Number(a.age) < 18) {
      notes.push("Minor (18 se kam): mata-pita/guardian ki consent chahiye (Annexure D). Passport 5 saal ya 18 saal ki umar tak valid.");
      if (Number(a.age) >= 15) notes.push("15-18 saal: chahein toh 10 saal wala adult passport le sakte hain, adult fee lagegi.");
      if (Number(a.age) < 4) notes.push("4 saal se chhote bachche ki white background wali photo saath le jaani hai.");
    }
    return {
      service_id: id,
      result: "yes",
      reasons: [s.eligibility.who_can_apply],
      application_type: a.lost_or_damaged ? "reissue (lost/damaged: extra documents and higher fee)" : "fresh or reissue",
      notes,
      missing,
      status: s.eligibility.status,
    };
  }

  if (id === "ayushman") {
    const missing: Ask[] = [];
    if (!has(a, "age")) missing.push(ask("age"));
    if (!has(a, "state")) missing.push(ask("state"));
    const senior = s.eligibility.senior_70_plus_rule;
    if (has(a, "age") && Number(a.age) >= 70)
      return {
        service_id: id,
        result: "yes",
        reasons: [senior.rule, `Card: ${senior.card}.`],
        how_to_get: "Aadhaar e-KYC se Ayushman Vay Vandana card. Missed call 1800-11-0770 ya beneficiary.nha.gov.in / Ayushman App.",
        status: "official (PIB)",
      };
    if (isPunjab(a.state)) {
      const pb = s.punjab_rule;
      return {
        service_id: id,
        result: "yes",
        reasons: [`Punjab: ${pb.current_state_scheme}. ${pb.who_is_covered_now}`, `Cover: ${pb.cover}.`],
        how_to_get: pb.where_to_get_card,
        documents: pb.documents_reported,
        status: pb.status,
        missing: has(a, "age") ? [] : [ask("age")],
      };
    }
    if (missing.length && !has(a, "state")) return { service_id: id, result: "need_more_info", missing };
    return {
      service_id: id,
      result: "maybe",
      reasons: ["Ayushman (PM-JAY) mein naam sarkari database (SECC 2011, RSBY, state data) se tay hota hai. Sirf sawaalon se pakka nahi bata sakte."],
      how_to_check: s.eligibility.how_to_check,
      links: [s.official_portals.beneficiary],
      helpline: "14555 (24x7, toll free)",
      status: "official",
      missing,
    };
  }

  // pm_kisan
  const order = [
    "owns_cultivable_land_in_own_name",
    "land_held_by_institution",
    "family_govt_employee_non_class4",
    "family_pension_10k_plus_non_class4",
    "family_paid_income_tax_last_year",
    "family_practising_professional",
    "family_constitutional_or_political_post",
  ];
  if (a.owns_cultivable_land_in_own_name === false)
    return {
      service_id: id,
      result: "no",
      reasons: [s.eligibility.land_in_whose_name, `Default eligible nahi: ${s.eligibility.not_eligible_by_default.join(", ")}.`],
      status: s.eligibility.status,
    };
  const ex = s.exclusions.categories as any[];
  const exMap: Record<string, string> = {
    land_held_by_institution: "EX1",
    family_constitutional_or_political_post: "EX3",
    family_govt_employee_non_class4: "EX4",
    family_pension_10k_plus_non_class4: "EX5",
    family_paid_income_tax_last_year: "EX6",
    family_practising_professional: "EX7",
  };
  for (const [field, exId] of Object.entries(exMap)) {
    if (a[field] === true) {
      const c = ex.find((e) => e.id === exId) || ex[0];
      return {
        service_id: id,
        result: "no",
        reasons: [s.exclusions.rule, `${c.category}: ${c.detail}${c.exception ? ` (Exception: ${c.exception})` : ""}`],
        status: s.exclusions.status,
      };
    }
  }
  const missing = order.filter((f) => !has(a, f)).map(ask);
  if (missing.length) return { service_id: id, result: "need_more_info", missing, note: "Ek-ek karke poochiye. Kisi ek exclusion par 'haan' = poora parivar ineligible." };
  return {
    service_id: id,
    result: "yes",
    reasons: [s.eligibility.who, s.eligibility.family_definition, `Fayda: Rs ${s.benefit.amount_per_year}/saal, ${s.benefit.installments} kishton mein (Rs ${s.benefit.amount_per_installment} har kisht).`],
    notes: ["Final approval state verification ke baad hi hota hai (Patwari / Tehsil / District)."],
    status: s.eligibility.status,
  };
}

/* ---------------- find_schemes ---------------- */

export function findSchemes(a: Args) {
  const out = [
    { service_id: "passport", name: S.passport.name, ...pick(checkEligibility({ service_id: "passport", is_indian_citizen: true, age: a.age })) },
    { service_id: "ayushman", name: S.ayushman_bharat_pmjay.name, ...pick(checkEligibility({ service_id: "ayushman", age: a.age, state: a.state })) },
    {
      service_id: "pm_kisan",
      name: S.pm_kisan.name,
      ...pick(
        checkEligibility({
          service_id: "pm_kisan",
          owns_cultivable_land_in_own_name: a.is_farmer_with_land,
          family_paid_income_tax_last_year: a.family_paid_income_tax_last_year,
          family_govt_employee_non_class4: a.family_govt_employee_non_class4,
        })
      ),
    },
  ];
  return { results: out, note: "Passport har nagrik ke liye hai. PM-Kisan 'need_more_info' ho toh check_eligibility se baaki sawaal poochiye." };
  function pick(r: any) {
    return { result: r.result, why: (r.reasons || []).slice(0, 2), missing: (r.missing || []).slice(0, 1) };
  }
}

/* ---------------- get_service_info ---------------- */

export function getServiceInfo(a: Args) {
  const id = a.service_id as ServiceId;
  const s = svc(id);
  const t = a.topic as string;
  const base = { service_id: id, topic: t, rule: RULE_NOTE };
  const P = S.passport, A = S.ayushman_bharat_pmjay, K = S.pm_kisan;

  if (t === "overview") {
    if (id === "passport") return { ...base, name: P.name, who: P.eligibility.who_can_apply, types: P.eligibility.application_types, portal: P.official_portal, status: P.eligibility.status };
    if (id === "ayushman") return { ...base, name: A.name, cover: A.benefit.cover, covered: A.benefit.covered, punjab: A.punjab_rule.cover, portals: A.official_portals, status: A.benefit.status };
    return { ...base, name: K.name, benefit: K.benefit, who: K.eligibility.who, portal: K.official_portal, status: K.benefit.status };
  }
  if (t === "fees") {
    if (id === "passport")
      return {
        ...base,
        effective_from: P.fees.effective_from,
        note: P.fees.note,
        table: P.fees.table,
        free_things: "Registration, form, appointment, police verification: koi sarkari fee nahi.",
        calculator: P.fees.fee_calculator_url,
        status: P.fees.status,
      };
    if (id === "ayushman")
      return { ...base, card_and_ekyc_fee: 0, hospital_desk_fee: 0, basis: A.fee.official_basis, illegal_demands: A.fee.illegal_demands, status: A.fee.status };
    return { ...base, fees: K.fees, status: K.fees_status, warning: "CSC par Rs 15 se zyada na dein. OTP / Face e-KYC ghar se free hai." };
  }
  if (t === "documents") {
    if (id === "passport")
      return {
        ...base,
        address_proof: P.documents.address_proof.map((d: any) => d.doc),
        address_rule: P.documents.address_rule,
        dob_proof: P.documents.dob_proof,
        one_document_for_both: P.documents.one_document_for_both.answer,
        practical_combo: P.documents.one_document_for_both.practical_combo,
        list_url: P.documents.document_advisory_url,
        status: P.documents.status,
      };
    if (id === "ayushman") return { ...base, documents: A.documents, punjab: A.punjab_rule.documents_reported, status: "official" };
    return { ...base, documents: K.documents, status: K.eligibility.status };
  }
  if (t === "steps") {
    if (id === "passport") return { ...base, steps: P.steps.map((x: any) => ({ n: x.step, name: x.name, mode: x.mode, detail: x.detail })), status: "user_research" };
    if (id === "ayushman") return { ...base, self_service: A.steps.self_service, assisted: A.steps.assisted, punjab: A.punjab_rule.where_to_get_card, status: A.steps.status };
    return { ...base, steps: K.steps, status: K.eligibility.status };
  }
  if (t === "timelines") {
    if (id === "passport") return { ...base, ...P.timelines };
    if (id === "ayushman") return { ...base, ...A.time_to_get_card };
    return { ...base, timelines: K.timelines, status: "user_research" };
  }
  if (t === "police_verification" && id === "passport") return { ...base, ...P.police_verification, bribe: "Police verification mein kisi bhi step par koi paisa nahi dena hota. Maange toh woh rishwat hai." };
  if (t === "ekyc" && id === "pm_kisan") return { ...base, ...K.ekyc };
  if (t === "status_check" && id === "pm_kisan") return { ...base, ...K.status_check };
  if (t === "common_problems") return { ...base, problems: s.common_problems };
  if (t === "dalal_warning") {
    if (id === "passport") return { ...base, points: P.dalal_risk_points, fee_vs_private: P.fee_vs_private_charge };
    if (id === "ayushman") return { ...base, points: A.fee.illegal_demands.map((d: string) => ({ pattern: d, truth: "Yeh sab free hai. Paisa maange toh 14555 par shikayat karein." })) };
    return { ...base, points: K.dalal_risk_points };
  }
  if (t === "helpline") {
    if (id === "passport") return { ...base, helplines: [P.helpline], grievance: "https://pgportal.gov.in" };
    return { ...base, helplines: s.helplines, grievance: "https://pgportal.gov.in" };
  }
  return { ...base, error: `Topic '${t}' is not available for ${id}.` };
}

/* ---------------- find_nearest_centre ---------------- */

function closeness(pin: string | null | undefined, target?: string): number {
  if (!pin || !target) return 0;
  let n = 0;
  while (n < 6 && pin[n] === target[n]) n++;
  return n;
}

export function findNearestCentre(a: Args) {
  const id = a.service_id as ServiceId;
  svc(id);
  const pin = a.pincode !== undefined && a.pincode !== null ? String(a.pincode).replace(/\D/g, "").slice(0, 6) || undefined : undefined;
  const CITY_ALIASES: Record<string, string> = { "जालंधर": "jalandhar", "ਜਲੰਧਰ": "jalandhar", jullundur: "jalandhar", "फगवाड़ा": "phagwara", "फगवारा": "phagwara", "ਫਗਵਾੜਾ": "phagwara", "होशियारपुर": "hoshiarpur", "ਹੁਸ਼ਿਆਰਪੁਰ": "hoshiarpur", lpu: "phagwara" };
  const rawCity = typeof a.city === "string" ? a.city.trim().toLowerCase() : undefined;
  const city = rawCity ? CITY_ALIASES[rawCity] || rawCity : undefined;
  if (!pin && !city) return { result: "need_more_info", missing: [{ field: "pincode", ask_hi: "Aapka pincode kya hai?", ask_en: "What is your pincode?" }] };

  const score = (c: any) => closeness(c.pincode, pin) * 10 + (city && String(c.city || c.address || "").toLowerCase().includes(city) ? 15 : 0);
  const SC = KB.service_centres;
  let list: any[] = [];
  let note = "";
  let extra: Record<string, unknown> = {};

  if (id === "passport") {
    list = (S.passport.nearest_centres as any[])
      .filter((c) => c.type !== "RPO")
      .filter((c) => (a.tatkaal ? c.tatkaal : true))
      .map((c) => ({ type: c.type, name: c.name, address: c.address, pincode: c.pincode, phone: c.phone, tatkaal: c.tatkaal, status: c.status, note: c.note }));
    note = "Appointment passportindia.gov.in par online book karke hi jaayein. POPSK Phagwara par Tatkaal nahi hota.";
    const help = (SC.csc_centres as any[])
      .map((c) => ({ type: "CSC", name: c.name, address: c.address, pincode: c.pincode, city: c.city, phone: c.phone, status: c.status }))
      .map((c) => ({ c, s: score(c) }))
      .sort((x, y) => y.s - x.s)
      .slice(0, 2)
      .map((r) => r.c);
    extra = {
      csc_for_form_help: help,
      csc_fee_rule: "Registration, form aur appointment ki koi sarkari fee nahi. CSC madad ki chhoti service fee le sakta hai jo sarkari fee nahi hai; pehle poochh lein. Police verification ke liye kabhi paisa nahi.",
    };
  } else {
    const cscs = (SC.csc_centres as any[]).map((c) => ({ type: "CSC", name: c.name, address: c.address, pincode: c.pincode, city: c.city, phone: c.phone, timing: c.timing, status: c.status }));
    const sewa = id === "ayushman" ? (SC.sewa_kendras as any[]).map((c) => ({ type: "Sewa Kendra", name: c.name, city: c.city, district: c.district, status: c.status })) : [];
    list = [...sewa, ...cscs];
    note =
      id === "ayushman"
        ? "Punjab mein MMSY card Sewa Kendra ya CSC par banta hai, aur card banwana free hai."
        : "CSC par biometric e-KYC ki batayi gayi fee Rs 15 hai, isse zyada na dein.";
  }
  const ranked = list.map((c) => ({ c, s: score(c) })).sort((x, y) => y.s - x.s);
  const top = ranked.slice(0, 3).map((r) => r.c);
  const inArea = (pin && /^14[4-6]/.test(pin)) || (city && /jalandhar|phagwara|hoshiarpur|kapurthala|nakodar|banga|goraya/.test(city));
  if (!inArea)
    return {
      result: "area_not_covered",
      centres: [],
      say: "Abhi Saathi ke paas sirf Jalandhar / Phagwara (Punjab) ke centres ka data hai. Doosre shehar ke liye official locator dekhein. Andaaze se koi centre ya address mat batana.",
      locators:
        id === "passport"
          ? ["https://www.passportindia.gov.in (Locate Passport Seva Kendra)", "Helpline 1800-258-1800"]
          : ["https://locator.csccloud.in (nearest CSC)", "CSC helpdesk 14599"],
      note,
    };
  return {
    centres: top,
    ...extra,
    note,
    coverage: "Phagwara / Jalandhar",
    verify: "Unverified ('third_party') centre ho toh user ko pehle phone karke confirm karne ko kahein.",
    helpline: id === "passport" ? S.passport.helpline.number : "CSC helpdesk 14599, Punjab Sewa Kendra 1100",
  };
}

/* ---------------- build_checklist ---------------- */

function passportFee(a: Args) {
  const age = has(a, "age") ? Number(a.age) : 18;
  const minor = age < 18;
  const lost = a.lost_or_damaged === true;
  const pages = Number(a.pages) === 60 ? 60 : 36;
  const table = S.passport.fees.table as any[];
  let cat: string;
  if (lost) cat = minor ? "Minor lost/damaged" : `Adult lost/damaged, ${pages} pages`;
  else cat = minor ? "Minor (<18) fresh/reissue, 36 pages" : `Adult (18+) fresh/reissue, ${pages} pages`;
  const row = table.find((r) => r.category === cat);
  return { category: cat, ...(has(a, "age") ? {} : { assumed: "Umar nahi batayi, isliye adult fee dikhayi. Bachche (18 se kam) ki fee kam hai." }), ...(minor && pages === 60 ? { note: "Minor ke liye 60 page ka option nahi; 36 page ki fee." } : {}), amount_inr: a.tatkaal ? row?.tatkaal : row?.normal, mode: a.tatkaal ? "Tatkaal (total, not add-on)" : "Normal", status: S.passport.fees.status, confirm: S.passport.fees.fee_calculator_url };
}

export function buildChecklist(a: Args) {
  const id = a.service_id as ServiceId;
  svc(id);
  if (id === "passport") {
    const P = S.passport;
    return {
      service_id: id,
      fee: passportFee(a),
      carry: ["Address proof (original + self-attested copy), jaise Aadhaar", "Date of birth proof, jaise Class 10 certificate ya birth certificate", "Appointment slip / ARN", ...(Number(a.age) < 18 ? ["Annexure D (parent consent)", "Mata-pita ke passport ki copy (agar hai)"] : []), ...(a.tatkaal ? ["Tatkaal list ke 3 documents + Tatkaal undertaking"] : [])],
      tip: P.documents.one_document_for_both.answer,
      where: a.tatkaal ? "Passport Seva Kendra (PSK) Jalandhar. POPSK Phagwara par Tatkaal nahi." : "PSK Jalandhar ya POPSK Phagwara (appointment ke hisaab se)",
      steps: P.steps.map((x: any) => `${x.step}. ${x.name} (${x.mode})`),
      never_pay_for: ["Appointment booking", "Police verification"],
      helpline: P.helpline.number,
      rule: RULE_NOTE,
    };
  }
  if (id === "ayushman") {
    const A = S.ayushman_bharat_pmjay;
    const pb = isPunjab(a.state);
    return {
      service_id: id,
      fee: { amount_inr: 0, status: "official", note: "Card aur e-KYC free hai. Paisa maange toh 14555 par shikayat." },
      carry: ["Aadhaar card", "Ration card / family ID (record dhoondhne ke liye)", "Aadhaar se juda mobile phone (OTP ke liye)", ...(pb ? ["Voter ID (Punjab)"] : [])],
      where: pb ? A.punjab_rule.where_to_get_card : "Ghar se beneficiary.nha.gov.in / Ayushman App, ya CSC / hospital ka Ayushman Mitra desk",
      steps: A.steps.self_service.steps,
      helpline: "14555",
      rule: RULE_NOTE,
    };
  }
  const K = S.pm_kisan;
  return {
    service_id: id,
    fee: { self: 0, csc_registration: 15, csc_biometric_ekyc: 15, status: K.fees_status, note: "Ghar se registration aur OTP/Face e-KYC free. CSC par Rs 15 se zyada na dein." },
    carry: K.documents.map((d: any) => d.doc),
    where: "Ghar se pmkisan.gov.in / PM-KISAN app, ya nearest CSC",
    steps: K.steps.map((x: any) => `${x.step}. ${x.name} (${x.mode})`),
    after: "e-KYC zaroori hai, warna kisht ruk jaati hai. Status: pmkisan.gov.in > Farmers Corner > Know Your Status.",
    helpline: "155261 / 1800-115-526",
    rule: RULE_NOTE,
  };
}

/* ---------------- input normalisation ---------------- */

const SERVICE_ALIASES: Record<string, ServiceId> = {
  passport: "passport", passports: "passport",
  ayushman: "ayushman", ayushman_bharat: "ayushman", ayushman_card: "ayushman", pmjay: "ayushman", pm_jay: "ayushman", mmsy: "ayushman",
  pm_kisan: "pm_kisan", pmkisan: "pm_kisan", kisan: "pm_kisan", pm_kisan_samman_nidhi: "pm_kisan",
};
const TRUE = /^(true|yes|y|haan|haa|ha|han|ji|ji haan|avunu|1)$/i;
const FALSE = /^(false|no|n|nahi|nahin|na|kaadu|ledu|0)$/i;

export function normaliseArgs(a: Args): Args {
  const o: Args = { ...a };
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "string") {
      const t = v.trim();
      if (k !== "state" && k !== "city" && k !== "pincode" && k !== "service_id" && k !== "topic") {
        if (TRUE.test(t)) o[k] = true;
        else if (FALSE.test(t)) o[k] = false;
      }
    }
  }
  if (o.service_id !== undefined) {
    const key = String(o.service_id).toLowerCase().trim().replace(/[\s-]+/g, "_");
    o.service_id = SERVICE_ALIASES[key] || key;
  }
  if (o.pincode !== undefined && o.pincode !== null) o.pincode = String(o.pincode);
  if (o.pages !== undefined) o.pages = Number(o.pages);
  if (o.age !== undefined && o.age !== null && o.age !== "") {
    const n = typeof o.age === "number" ? o.age : Number(String(o.age).replace(/[^\d.]/g, ""));
    o.age = Number.isFinite(n) && n >= 0 && n <= 120 && String(o.age).replace(/[^\d]/g, "") !== "" ? Math.floor(n) : "__invalid__";
  }
  return o;
}

const SUPPORTED = ["passport", "ayushman", "pm_kisan"];

/* ---------------- dispatcher ---------------- */

export const TOOLS: Record<string, (a: Args) => unknown> = {
  check_eligibility: checkEligibility,
  find_schemes: findSchemes,
  get_service_info: getServiceInfo,
  find_nearest_centre: findNearestCentre,
  build_checklist: buildChecklist,
};

export function runTool(name: string, args: Args): unknown {
  const fn = TOOLS[name];
  if (!fn) return { error: `Unknown tool ${name}` };
  const a = normaliseArgs(args || {});
  if (a.age === "__invalid__")
    return { result: "need_more_info", missing: [{ field: "age", ask_hi: "Umar samajh nahi aayi. Saalon mein umar batayiye, jaise 35.", ask_en: "I didn't get the age. Please say it in years, e.g. 35." }] };
  if (name !== "find_schemes" && a.service_id !== undefined && !SUPPORTED.includes(a.service_id))
    return {
      result: "not_supported",
      asked_for: args.service_id,
      supported: ["Passport", "Ayushman Bharat / Punjab MMSY", "PM-Kisan"],
      say: "Abhi Saathi sirf Passport, Ayushman card aur PM-Kisan mein poori madad karta hai. Doosri yojana ke liye apna nazdeeki CSC ya helpline 14599, ya myscheme.gov.in dekhein. Andaaze se fees ya niyam mat batana.",
    };
  if (name !== "find_schemes" && a.service_id === undefined)
    return { result: "need_more_info", missing: [{ field: "service_id", ask_hi: "Kis kaam ke liye: passport, Ayushman card ya PM-Kisan?", ask_en: "Which service: passport, Ayushman card or PM-Kisan?" }] };
  try {
    return fn(a);
  } catch (e) {
    return { error: (e as Error).message };
  }
}
