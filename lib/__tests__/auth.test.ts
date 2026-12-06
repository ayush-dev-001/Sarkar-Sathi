// Offline tests for token verification, the middleware and input validation. fetch is mocked.
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";

const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
// (no top-level await: the project compiles tests as CommonJS)
let kp: CryptoKeyPair, evil: CryptoKeyPair, jwk: JsonWebKey & { kid: string; alg: string };

async function makeJwt(payload: Record<string, unknown>, key?: CryptoKey, kid = "k1") {
  key = key ?? kp.privateKey;
  const h = enc({ alg: "ES256", kid, typ: "JWT" });
  const p = enc(payload);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${Buffer.from(sig).toString("base64url")}`;
}
const now = () => Math.floor(Date.now() / 1000);
const good = (extra = {}) => ({ sub: "11111111-1111-1111-1111-111111111111", role: "authenticated", iss: "https://demo.supabase.co/auth/v1", exp: now() + 600, email: "a@b.in", ...extra });

const realFetch = globalThis.fetch;
let refreshed = 0;
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  const u = String(url);
  if (u.endsWith("/auth/v1/.well-known/jwks.json")) return new Response(JSON.stringify({ keys: [jwk] }));
  if (u.includes("/auth/v1/token?grant_type=refresh_token")) {
    const body = JSON.parse(String(init?.body || "{}"));
    if (body.refresh_token !== "rt-ok") return new Response("{}", { status: 400 });
    refreshed++;
    return new Response(JSON.stringify({ access_token: await makeJwt(good()), refresh_token: "rt-new", expires_in: 3600, user: { id: good().sub } }));
  }
  return realFetch(url, init);
}) as typeof fetch;

let auth: typeof import("../auth");
let middleware: typeof import("../../middleware").middleware;
let v: typeof import("../validate");
let NextRequest: typeof import("next/server").NextRequest;
const ready = (async () => {
  kp = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  evil = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "k1", alg: "ES256" };
  auth = await import("../auth");
  middleware = (await import("../../middleware")).middleware;
  v = await import("../validate");
  NextRequest = (await import("next/server")).NextRequest;
})();

test("valid ES256 token is accepted", async () => {
  await ready;
  const r = await auth.verifyAccessToken(await makeJwt(good()));
  assert.equal(r?.uid, good().sub);
});

test("expired, forged, wrong-role, wrong-issuer and garbage tokens are rejected", async () => {
  await ready;
  assert.equal(await auth.verifyAccessToken(await makeJwt(good({ exp: now() - 5 }))), null);
  assert.equal(await auth.verifyAccessToken(await makeJwt(good(), evil.privateKey)), null);
  assert.equal(await auth.verifyAccessToken(await makeJwt(good({ role: "anon" }))), null);
  assert.equal(await auth.verifyAccessToken(await makeJwt(good({ iss: "https://evil.supabase.co/auth/v1" }))), null);
  assert.equal(await auth.verifyAccessToken(await makeJwt(good(), kp.privateKey, "unknown-kid")), null);
  assert.equal(await auth.verifyAccessToken("not.a.jwt"), null);
  assert.equal(await auth.verifyAccessToken(undefined), null);
  // "alg: none" style token
  const none = `${enc({ alg: "none" })}.${enc(good())}.`;
  assert.equal(await auth.verifyAccessToken(none), null);
});

const req = (path: string, cookies: Record<string, string> = {}, headers: Record<string, string> = {}) =>
  new NextRequest(`https://site.test${path}`, { headers: { cookie: Object.entries(cookies).map(([k, x]) => `${k}=${x}`).join("; "), ...headers } });

test("middleware: no session -> API 401, page redirects to /login", async () => {
  await ready;
  const api = await middleware(req("/api/chat"));
  assert.equal(api.status, 401);
  const page = await middleware(req("/saathi"));
  assert.equal(page.status, 307);
  assert.match(page.headers.get("location") || "", /\/login\?next=%2Fsaathi$/);
});

test("middleware: valid cookie passes and sets the verified uid header", async () => {
  await ready;
  const res = await middleware(req("/api/chat", { ss_at: await makeJwt(good()) }));
  assert.equal(res.headers.get("x-middleware-override-headers")?.includes("x-ss-uid"), true);
  assert.equal(res.headers.get("x-middleware-request-x-ss-uid"), good().sub);
});

test("middleware: a forged x-ss-uid header from the browser is ignored", async () => {
  await ready;
  const res = await middleware(req("/api/chat", {}, { "x-ss-uid": "attacker", "x-ss-at": "x" }));
  assert.equal(res.status, 401);
});

test("middleware: expired access token is refreshed with the refresh token", async () => {
  await ready;
  const before = refreshed;
  const res = await middleware(req("/api/chat", { ss_at: await makeJwt(good({ exp: now() - 5 })), ss_rt: "rt-ok" }));
  assert.equal(refreshed, before + 1);
  assert.equal(res.headers.get("x-middleware-request-x-ss-uid"), good().sub);
  assert.match(res.headers.get("set-cookie") || "", /ss_rt=rt-new/);
  assert.match(res.headers.get("set-cookie") || "", /HttpOnly/i);
});

test("middleware: bad refresh token -> 401 and cookies cleared", async () => {
  await ready;
  const res = await middleware(req("/api/chat", { ss_rt: "stolen" }));
  assert.equal(res.status, 401);
  assert.match(res.headers.get("set-cookie") || "", /ss_at=;/);
});

test("validation helpers", async () => {
  await ready;
  assert.equal(v.str(" Ramesh ", { max: 10 }), "Ramesh");
  assert.throws(() => v.str(42), v.BadInput);
  assert.throws(() => v.str("x".repeat(11), { max: 10 }), v.BadInput);
  assert.throws(() => v.str("abc", { pattern: v.EMAIL_RE }), v.BadInput);
  assert.equal(v.EMAIL_RE.test("ayush@lpu.in"), true);
  assert.equal(v.EMAIL_RE.test("<script>@x.com"), false);
  assert.equal(v.PHONE_RE.test("9876543210"), true);
  assert.equal(v.PHONE_RE.test("1234567890"), false);
  assert.equal(v.oneOf("te", v.LANGS, "hi"), "te");
  assert.equal(v.oneOf("fr", v.LANGS, "hi"), "hi");
  const big = new Request("https://x", { method: "POST", body: "x".repeat(3000) });
  await assert.rejects(v.readJson(big, 2000), v.BadInput);
  const arr = new Request("https://x", { method: "POST", body: "[1,2]" });
  await assert.rejects(v.readJson(arr), v.BadInput);
});
