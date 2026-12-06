import { NextResponse, type NextRequest } from "next/server";
import { AT_COOKIE, RT_COOKIE, authConfigured, sbAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const at = req.cookies.get(AT_COOKIE)?.value;
  // Ends the session on Supabase too, so a copied refresh token stops working.
  if (at && authConfigured()) await sbAuth("logout?scope=local", {}, at).catch(() => null);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(AT_COOKIE);
  res.cookies.delete(RT_COOKIE);
  return res;
}
