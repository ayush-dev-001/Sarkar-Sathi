// Document Check: Gemini only CLASSIFIES the document type (fixed list).
// What the document is valid for comes from the knowledge base below, not from the model.
// No personal data (numbers, names, addresses, dates) is ever returned.

export const DOC_TYPES = [
  "aadhaar", "voter_id", "pan", "birth_certificate", "class10_certificate", "school_leaving_certificate",
  "driving_licence", "bank_passbook", "electricity_bill", "water_bill", "gas_connection", "rent_agreement",
  "ration_card", "land_record", "passport", "other", "unclear",
] as const;
export type DocType = (typeof DOC_TYPES)[number];
type YN = "yes" | "no" | "conditional";

// From data/knowledge_base.json → passport.documents (address_proof, dob_proof, one_document_for_both) and the other schemes' document lists.
const RULES: Record<DocType, { address: YN; dob: YN; ayushman: boolean; pmkisan: boolean; notes: string[] }> = {
  aadhaar: { address: "yes", dob: "no", ayushman: true, pmkisan: true, notes: ["aadhaar_dob", "aadhaar_validation"] },
  voter_id: { address: "yes", dob: "conditional", ayushman: false, pmkisan: false, notes: ["voter_exact_dob"] },
  pan: { address: "no", dob: "yes", ayushman: false, pmkisan: false, notes: [] },
  birth_certificate: { address: "no", dob: "yes", ayushman: false, pmkisan: false, notes: ["born_after_2023"] },
  class10_certificate: { address: "no", dob: "yes", ayushman: false, pmkisan: false, notes: ["non_ecr"] },
  school_leaving_certificate: { address: "no", dob: "yes", ayushman: false, pmkisan: false, notes: [] },
  driving_licence: { address: "no", dob: "yes", ayushman: false, pmkisan: false, notes: [] },
  bank_passbook: { address: "conditional", dob: "no", ayushman: false, pmkisan: true, notes: ["passbook_photo"] },
  electricity_bill: { address: "conditional", dob: "no", ayushman: false, pmkisan: false, notes: ["bill_advisory"] },
  water_bill: { address: "conditional", dob: "no", ayushman: false, pmkisan: false, notes: ["bill_advisory"] },
  gas_connection: { address: "conditional", dob: "no", ayushman: false, pmkisan: false, notes: ["conditions_apply"] },
  rent_agreement: { address: "conditional", dob: "no", ayushman: false, pmkisan: false, notes: ["bill_advisory"] },
  ration_card: { address: "no", dob: "no", ayushman: true, pmkisan: false, notes: ["ration_family"] },
  land_record: { address: "no", dob: "no", ayushman: false, pmkisan: true, notes: ["land_own_name"] },
  passport: { address: "conditional", dob: "yes", ayushman: false, pmkisan: false, notes: ["old_passport"] },
  other: { address: "no", dob: "no", ayushman: false, pmkisan: false, notes: ["other_doc"] },
  unclear: { address: "no", dob: "no", ayushman: false, pmkisan: false, notes: ["retake"] },
};

export type DocVerdict = {
  doc: DocType;
  readable: boolean;
  passport: { address: YN; dob: YN };
  ayushman: boolean;
  pmkisan: boolean;
  notes: string[];
  source: string;
  status: string;
};

export function verdictFor(doc: string, readable: boolean, exactDobVisible: boolean | null): DocVerdict {
  const d: DocType = (DOC_TYPES as readonly string[]).includes(doc) ? (doc as DocType) : "unclear";
  const r = RULES[d];
  let dob = r.dob;
  if (d === "voter_id" && exactDobVisible === true) dob = "yes";
  if (d === "voter_id" && exactDobVisible === false) dob = "no";
  return {
    doc: d,
    readable,
    passport: { address: r.address, dob },
    ayushman: r.ayushman,
    pmkisan: r.pmkisan,
    notes: readable ? r.notes : [...r.notes, "blurry"],
    source: "https://www.passportindia.gov.in/psp/ListDocuments",
    status: "user_research",
  };
}

export const CLASSIFY_PROMPT = `You look at ONE photo of an Indian document and only classify what TYPE of document it is.
Allowed types: ${DOC_TYPES.join(", ")}.
Use "unclear" if you cannot tell, "other" if it is a document not in the list.
STRICT PRIVACY: never transcribe, return or mention any numbers, names, addresses, dates or photos of people. Only fill the fields of the schema.
Fields:
- doc_type: one of the allowed types
- readable: true if the photo is clear enough for an officer to read (not blurry, not cut off)
- exact_dob_visible: only for voter_id, true if a full date of birth (day, month, year) is printed (not just age); otherwise null`;

export const CLASSIFY_SCHEMA = {
  type: "OBJECT",
  properties: {
    doc_type: { type: "STRING", enum: [...DOC_TYPES] },
    readable: { type: "BOOLEAN" },
    exact_dob_visible: { type: "BOOLEAN", nullable: true },
  },
  required: ["doc_type", "readable"],
};
