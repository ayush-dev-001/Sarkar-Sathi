import { SB_URL, SB_KEY } from "./auth";
// Best-effort abuse guard for the paid APIs (Gemini, ElevenLabs).
// In-memory: each server instance keeps its own counts, so this slows a script down
// but is not a hard cap. The hard cap is the quota/budget set in Google Cloud and ElevenLabs.
const hits = new Map<string, number[]>();
const daily = new Map<string, { day: string; n: number }>();

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Returns null if allowed, otherwise "minute" | "day" | "global". Counts the request when allowed. */
export function limit(req: Request, bucket: string, perMin: number, perDay: number, globalPerDay: number): null | "minute" | "day" | "global" {
  const now = Date.now();
  const today = new Date().toDateString();
  const g = daily.get(bucket);
  if (!g || g.day !== today) daily.set(bucket, { day: today, n: 0 });
  const gd = daily.get(bucket)!;
  if (gd.n >= globalPerDay) return "global";

  const key = `${bucket}:${clientIp(req)}`;
  const arr = (hits.get(key) || []).filter((t) => now - t < 86_400_000);
  if (arr.filter((t) => now - t < 60_000).length >= perMin) return "minute";
  if (arr.length >= perDay) return "day";
  arr.push(now);
  hits.set(key, arr);
  gd.n++;
  if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); if (hits.size < 2500) break; }
  return null;
}

export const envNum = (name: string, dflt: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : dflt;
};

// ---------- Per-user limits stored in Postgres (survive restarts and are shared by every server instance) ----------

const memUser = new Map<string, { w: number; n: number }>();

/** true = allowed. Counts the call. Falls back to an in-memory window if the database can't be reached. */
export async function userLimit(caller: { uid: string; at: string }, bucket: string, windowSec: number, max: number): Promise<boolean> {
  try {
    const res = await fetch(`${SB_URL}/rest/v1/rpc/rate_hit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${caller.at}` },
      body: JSON.stringify({ p_bucket: bucket, p_window_seconds: windowSec, p_max: max }),
      cache: "no-store",
    });
    if (res.ok) return (await res.json()) === true;
    console.error("rate_hit failed", res.status);
  } catch (e) {
    console.error("rate_hit error", (e as Error).message);
  }
  const w = Math.floor(Date.now() / 1000 / windowSec);
  const k = `${caller.uid}:${bucket}`;
  const cur = memUser.get(k);
  const n = cur && cur.w === w ? cur.n + 1 : 1;
  memUser.set(k, { w, n });
  if (memUser.size > 5000) memUser.clear();
  return n <= max;
}
