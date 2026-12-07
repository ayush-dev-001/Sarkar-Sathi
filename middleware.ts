// Every protected page and API passes through here. The token in the cookie is verified (signature + expiry),
// refreshed if it has expired, and the verified user id is handed to the route in a header the browser can't forge.
import { NextResponse, type NextRequest } from "next/server";
import { AT_COOKIE, AT_HEADER, RT_COOKIE, UID_HEADER, authConfigured, cookieOpts, refreshSession, verifyAccessToken, type Session } from "@/lib/auth";
import { BYPASS_COOKIE, bypassToken, maintenanceOn } from "@/lib/maintenance";

// Paths that need a signed-in user.
const PROTECTED = [/^\/saathi(\/|$)/, /^\/api\/chat$/, /^\/api\/doc-check$/, /^\/api\/agent\//, /^\/api\/call\//, /^\/api\/profile$/, /^\/api\/auth\/me$/];

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isApi = path.startsWith("/api/");

  // 1) Maintenance mode: everything (pages + APIs) is closed, except for the owner's preview cookie.
  if (await maintenanceOn()) {
    const token = bypassToken();
    const preview = req.nextUrl.searchParams.get("preview");
    if (token && preview === token) {
      const url = req.nextUrl.clone();
      url.searchParams.delete("preview");
      const r = NextResponse.redirect(url);
      r.cookies.set(BYPASS_COOKIE, token, cookieOpts(60 * 60 * 12));
      return r;
    }
    if (!token || req.cookies.get(BYPASS_COOKIE)?.value !== token) {
      if (isApi) return NextResponse.json({ error: "maintenance" }, { status: 503, headers: { "Retry-After": "3600" } });
      const url = req.nextUrl.clone();
      url.pathname = "/maintenance";
      url.search = "";
      return NextResponse.rewrite(url, { status: 503, headers: { "Retry-After": "3600", "Cache-Control": "no-store" } });
    }
  }

  // 2) Public paths go straight through.
  if (!PROTECTED.some((re) => re.test(path))) return NextResponse.next();

  const deny = (status: number, error: string) => {
    if (isApi) {
      const r = NextResponse.json({ error }, { status });
      if (status === 401) { r.cookies.delete(AT_COOKIE); r.cookies.delete(RT_COOKIE); }
      return r;
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  };

  if (!authConfigured()) return deny(503, "auth_not_configured");

  // Never trust these headers from the browser.
  const headers = new Headers(req.headers);
  headers.delete(UID_HEADER);
  headers.delete(AT_HEADER);

  let at = req.cookies.get(AT_COOKIE)?.value;
  let user = await verifyAccessToken(at).catch(() => null);
  let fresh: Session | null = null;
  if (!user) {
    const rt = req.cookies.get(RT_COOKIE)?.value;
    if (rt && rt.length < 512) {
      fresh = await refreshSession(rt).catch(() => null);
      if (fresh) {
        at = fresh.access_token;
        user = await verifyAccessToken(at).catch(() => null);
      }
    }
  }
  if (!user || !at) return deny(401, "login_required");

  headers.set(UID_HEADER, user.uid);
  headers.set(AT_HEADER, at);
  const res = NextResponse.next({ request: { headers } });
  if (fresh) {
    res.cookies.set(AT_COOKIE, fresh.access_token, cookieOpts(fresh.expires_in || 3600));
    res.cookies.set(RT_COOKIE, fresh.refresh_token, cookieOpts(60 * 60 * 24 * 30));
  }
  return res;
}

export const config = {
  // Everything except Next internals, static files, the maintenance page itself, the health check and
  // the ElevenLabs tool webhooks (those have their own shared-secret check).
  matcher: ["/((?!_next/|favicon\\.ico|maintenance|api/health|api/tools/|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|mp4|webm|mp3|wav|woff2?|ttf|css|js|map|txt|xml|json)$).*)"],
};
