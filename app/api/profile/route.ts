// Save the signed-in user's profile. Row Level Security makes sure a user can only write their own row.
import { NextResponse } from "next/server";
import { callerFrom, sbRest } from "@/lib/auth";
import { userLimit } from "@/lib/ratelimit";
import { BadInput, LANGS, PHONE_RE, oneOf, optStr, readJson, str } from "@/lib/validate";

export async function PUT(req: Request) {
  const c = callerFrom(req);
  if (!c) return NextResponse.json({ error: "login_required" }, { status: 401 });
  if (!(await userLimit(c, "profile", 3600, 30))) return NextResponse.json({ error: "too_many" }, { status: 429 });
  let row;
  try {
    const b = await readJson(req, 4_000);
    row = {
      id: c.uid,
      name: str(b.name, { min: 1, max: 60, field: "name", pattern: /^[^<>{}\\]+$/ }),
      phone: optStr(String(b.phone ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""), { pattern: PHONE_RE, field: "phone" }) ?? null,
      state: str(b.state, { min: 1, max: 40, field: "state", pattern: /^[A-Za-z .&-]+$/ }),
      lang: oneOf(b.lang, LANGS, "hi"),
    };
  } catch (e) {
    if (e instanceof BadInput) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
  const r = await sbRest("profiles?on_conflict=id", c.at, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(row),
  });
  if (!r.ok) {
    console.error("profile save failed", r.status, (await r.text().catch(() => "")).slice(0, 200));
    return NextResponse.json({ error: "save_failed" }, { status: 502 });
  }
  const [saved] = await r.json();
  return NextResponse.json({ ok: true, profile: { name: saved.name, phone: saved.phone, state: saved.state, lang: saved.lang } });
}
