// Who am I? (behind the middleware, so 401 when not signed in)
import { NextResponse } from "next/server";
import { callerFrom, sbRest } from "@/lib/auth";

export async function GET(req: Request) {
  const c = callerFrom(req);
  if (!c) return NextResponse.json({ error: "login_required" }, { status: 401 });
  const pr = await sbRest(`profiles?select=name,phone,state,lang&id=eq.${encodeURIComponent(c.uid)}`, c.at);
  const profile = pr.ok ? (await pr.json().catch(() => []))[0] || null : null;
  return NextResponse.json({ ok: true, profile });
}
