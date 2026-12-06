// Step 1 of login: email a 6-digit code. Supabase Auth also rate-limits this per project and per address.
import { NextResponse } from "next/server";
import { authConfigured, sbAuth } from "@/lib/auth";
import { limit } from "@/lib/ratelimit";
import { BadInput, EMAIL_RE, readJson, str } from "@/lib/validate";

export async function POST(req: Request) {
  if (!authConfigured()) return NextResponse.json({ error: "auth_not_configured" }, { status: 503 });
  if (limit(req, "otp", 3, 20, 2000)) return NextResponse.json({ error: "too_many" }, { status: 429 });
  try {
    const body = await readJson(req, 2_000);
    const email = str(body.email, { max: 254, pattern: EMAIL_RE, field: "email" }).toLowerCase();
    const r = await sbAuth("otp", { email, create_user: true });
    if (r.status === 429) return NextResponse.json({ error: "too_many" }, { status: 429 });
    if (!r.ok) {
      console.error("otp send failed", r.status, String(r.data?.msg || r.data?.error_code || "").slice(0, 120));
      return NextResponse.json({ error: "send_failed" }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof BadInput) return NextResponse.json({ error: "bad_email" }, { status: 400 });
    throw e;
  }
}
