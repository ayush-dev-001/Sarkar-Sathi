// Supabase Auth over plain fetch (no extra packages). Works in both the Edge middleware and Node route handlers.
// Secrets: none. SUPABASE_URL and the publishable key are public by design; access/refresh tokens live in httpOnly cookies.

export const SB_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/$/, "");
export const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || "";
export const authConfigured = () => !!(SB_URL && SB_KEY);

export const AT_COOKIE = "ss_at"; // access token (short-lived JWT)
export const RT_COOKIE = "ss_rt"; // refresh token
export const UID_HEADER = "x-ss-uid"; // set ONLY by middleware after verifying the token
export const AT_HEADER = "x-ss-at";

export type Session = { access_token: string; refresh_token: string; expires_in: number; user: { id: string; email?: string } };
export type Verified = { uid: string; email?: string; exp: number };

export async function sbAuth(path: string, body: unknown, bearer?: string): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`${SB_URL}/auth/v1/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SB_KEY, ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
    body: JSON.stringify(body ?? {}),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** PostgREST call as the signed-in user, so Row Level Security applies. */
export async function sbRest(path: string, accessToken: string, init: RequestInit = {}) {
  return fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${accessToken}`, ...(init.headers || {}) },
    cache: "no-store",
  });
}

export async function refreshSession(refreshToken: string): Promise<Session | null> {
  const r = await sbAuth("token?grant_type=refresh_token", { refresh_token: refreshToken });
  return r.ok && r.data?.access_token ? (r.data as Session) : null;
}

// ---------- JWT verification ----------
const b64urlToBytes = (s: string) => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "="));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
};
const decodeJson = (s: string) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

let jwks: { keys: any[]; at: number } | null = null;
async function getJwks() {
  if (jwks && Date.now() - jwks.at < 10 * 60_000) return jwks.keys;
  const res = await fetch(`${SB_URL}/auth/v1/.well-known/jwks.json`, { headers: { apikey: SB_KEY } });
  const j = await res.json().catch(() => ({ keys: [] }));
  jwks = { keys: Array.isArray(j.keys) ? j.keys : [], at: Date.now() };
  return jwks.keys;
}

// Tokens signed with the legacy shared secret (HS256) can't be checked locally without that secret,
// so we ask Supabase once and cache the answer until the token expires.
const remoteOk = new Map<string, number>();

export async function verifyAccessToken(token: string | undefined): Promise<Verified | null> {
  if (!token || !authConfigured()) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || token.length > 4096) return null;
  let header: any, payload: any;
  try {
    header = decodeJson(parts[0]);
    payload = decodeJson(parts[1]);
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= now) return null;
  if (payload.role !== "authenticated" || typeof payload.sub !== "string") return null;
  if (payload.iss && payload.iss !== `${SB_URL}/auth/v1`) return null;
  const out: Verified = { uid: payload.sub, email: payload.email, exp: payload.exp };

  const alg = header.alg;
  if (alg === "ES256" || alg === "RS256") {
    const key = (await getJwks()).find((k) => k.kid === header.kid);
    if (!key) return null;
    const params = alg === "ES256" ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const cryptoKey = await crypto.subtle.importKey("jwk", key, params, false, ["verify"]);
    const ok = await crypto.subtle.verify(
      alg === "ES256" ? { name: "ECDSA", hash: "SHA-256" } : { name: "RSASSA-PKCS1-v1_5" },
      cryptoKey,
      b64urlToBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    return ok ? out : null;
  }
  if (alg === "HS256") {
    const cached = remoteOk.get(token);
    if (cached && cached > now) return out;
    const res = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const u = await res.json().catch(() => null);
    if (u?.id !== payload.sub) return null;
    if (remoteOk.size > 5000) remoteOk.clear();
    remoteOk.set(token, payload.exp);
    return out;
  }
  return null;
}

export const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

/** In a route handler behind the middleware: who is calling? */
export function callerFrom(req: Request): { uid: string; at: string } | null {
  const uid = req.headers.get(UID_HEADER);
  const at = req.headers.get(AT_HEADER);
  return uid && at ? { uid, at } : null;
}
