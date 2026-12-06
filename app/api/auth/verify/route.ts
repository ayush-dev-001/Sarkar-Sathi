// Step 2 of login: check the emailed code, then keep the session in httpOnly cookies (never readable by page scripts).
import { NextResponse } from "next/server";
import { AT_COOKIE, RT_COOKIE, authConfigured, cookieOpts, sbAuth, sbRest, type Session } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { BadInput, EMAIL_RE, readJson, str } from "@/lib/validate";

export async function POST(req: Request) {
  if (!authConfigured()) return NextResponse.json({ error: "auth_not_configured" }, { status: 503 });
  if (limit(req, "verify", 8, 60, 5000)) return NextResponse.json({ error: "too_many" }, { status: 429 });
  let email: string, code: string;
  try {
    const body = await readJson(req, 2_000);
    email = str(body.email, { max: 254, pattern: EMAIL_RE, field: "email" }).toLowerCase();
    code = str(body.code, { pattern: /^\d{6,10}$/, field: "code" });
  } catch (e) {
    if (e instanceof BadInput) return NextResponse.json({ error: "bad_code" }, { status: 400 });
    throw e;
  }
  const r = await sbAuth("verify", { type: "email", email, token: code });
  if (r.status === 429) return NextResponse.json({ error: "too_many" }, { status: 429 });
  if (!r.ok || !r.data?.access_token) return NextResponse.json({ error: "wrong_code" }, { status: 401 });
  const s = r.data as Session;

  let profile = null;
  const pr = await sbRest(`profiles?select=name,phone,state,lang&id=eq.${encodeURIComponent(s.user.id)}`, s.access_token);
  if (pr.ok) profile = (await pr.json().catch(() => []))[0] || null;

  const res = NextResponse.json({ ok: true, email: s.user.email, profile });
  res.cookies.set(AT_COOKIE, s.access_token, cookieOpts(s.expires_in || 3600));
  res.cookies.set(RT_COOKIE, s.refresh_token, cookieOpts(60 * 60 * 24 * 30));
  return res;
}
