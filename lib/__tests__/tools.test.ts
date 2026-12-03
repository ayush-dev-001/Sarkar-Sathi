import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEligibility, findSchemes, getServiceInfo, findNearestCentre, buildChecklist, runTool } from "../tools";

test("passport: non-citizen is not eligible", () => {
  assert.equal(checkEligibility({ service_id: "passport", is_indian_citizen: false }).result, "no");
});
test("passport: asks citizenship first", () => {
  const r: any = checkEligibility({ service_id: "passport" });
  assert.equal(r.result, "need_more_info");
  assert.equal(r.missing[0].field, "is_indian_citizen");
});
test("passport: minor gets consent note", () => {
  const r: any = checkEligibility({ service_id: "passport", is_indian_citizen: true, age: 12 });
  assert.equal(r.result, "yes");
  assert.ok(r.notes.join(" ").includes("Annexure D"));
});
test("passport fee: adult 36 normal = 2500, tatkaal = 5000 (from KB)", () => {
  assert.equal((buildChecklist({ service_id: "passport", age: 25 }) as any).fee.amount_inr, 2500);
  assert.equal((buildChecklist({ service_id: "passport", age: 25, tatkaal: true }) as any).fee.amount_inr, 5000);
  assert.equal((buildChecklist({ service_id: "passport", age: 10 }) as any).fee.amount_inr, 1750);
  assert.equal((buildChecklist({ service_id: "passport", age: 30, lost_or_damaged: true, pages: 60 }) as any).fee.amount_inr, 6000);
});
test("ayushman: 70+ anywhere is yes", () => {
  assert.equal(checkEligibility({ service_id: "ayushman", age: 72, state: "Bihar" }).result, "yes");
});
test("ayushman: Punjab resident is yes (MMSY)", () => {
  assert.equal(checkEligibility({ service_id: "ayushman", age: 30, state: "Punjab" }).result, "yes");
});
test("ayushman: other state under 70 is maybe, never yes", () => {
  const r: any = checkEligibility({ service_id: "ayushman", age: 30, state: "Delhi" });
  assert.equal(r.result, "maybe");
  assert.ok(r.how_to_check);
});
test("pm_kisan: income tax payer family is no", () => {
  assert.equal(checkEligibility({ service_id: "pm_kisan", owns_cultivable_land_in_own_name: true, family_paid_income_tax_last_year: true }).result, "no");
});
test("pm_kisan: no land in own name is no", () => {
  assert.equal(checkEligibility({ service_id: "pm_kisan", owns_cultivable_land_in_own_name: false }).result, "no");
});
test("pm_kisan: asks remaining exclusions one by one", () => {
  const r: any = checkEligibility({ service_id: "pm_kisan", owns_cultivable_land_in_own_name: true });
  assert.equal(r.result, "need_more_info");
  assert.ok(r.missing.length >= 5);
});
test("pm_kisan: all clear is yes with 6000", () => {
  const r: any = checkEligibility({ service_id: "pm_kisan", owns_cultivable_land_in_own_name: true, land_held_by_institution: false, family_govt_employee_non_class4: false, family_pension_10k_plus_non_class4: false, family_paid_income_tax_last_year: false, family_practising_professional: false, family_constitutional_or_political_post: false });
  assert.equal(r.result, "yes");
  assert.ok(r.reasons.join(" ").includes("6000"));
});
test("find_schemes: Punjab farmer", () => {
  const r: any = findSchemes({ state: "Punjab", age: 45, is_farmer_with_land: true });
  assert.deepEqual(r.results.map((x: any) => x.result), ["yes", "yes", "need_more_info"]);
});
test("nearest centre: tatkaal excludes POPSK", () => {
  const r: any = findNearestCentre({ service_id: "passport", pincode: "144401", tatkaal: true });
  assert.ok(r.centres.every((c: any) => c.type === "PSK"));
});
test("nearest centre: Phagwara pincode ranks Phagwara CSC first", () => {
  const r: any = findNearestCentre({ service_id: "pm_kisan", pincode: "144401" });
  assert.equal(r.centres[0].pincode, "144401");
});
test("nearest centre: asks pincode", () => {
  assert.equal((findNearestCentre({ service_id: "ayushman" }) as any).result, "need_more_info");
});
test("service info: ayushman fee is 0 and official", () => {
  const r: any = getServiceInfo({ service_id: "ayushman", topic: "fees" });
  assert.equal(r.card_and_ekyc_fee, 0);
  assert.equal(r.status, "official");
});
test("all topics return without throwing", () => {
  for (const s of ["passport", "ayushman", "pm_kisan"]) for (const t of ["overview","fees","documents","steps","timelines","police_verification","ekyc","status_check","common_problems","dalal_warning","helpline"]) getServiceInfo({ service_id: s, topic: t });
});
test("bad input is a tool error, not a crash", () => {
  assert.ok((runTool("check_eligibility", { service_id: "xyz" }) as any).error);
  assert.ok((runTool("nope", {}) as any).error);
});
test("nearest centre: passport also suggests a CSC for form help with fee rule", () => {
  const r: any = findNearestCentre({ service_id: "passport", pincode: "144411" });
  assert.equal(r.csc_for_form_help.length, 2);
  assert.equal(r.csc_for_form_help[0].pincode, "144411");
  assert.ok(r.csc_fee_rule.includes("sarkari fee nahi"));
});
