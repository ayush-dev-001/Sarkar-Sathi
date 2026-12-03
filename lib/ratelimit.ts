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
