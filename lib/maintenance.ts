// Maintenance switch. Source of truth is the `site_settings` row key='maintenance' in Supabase
// (flip it with SQL, no redeploy). MAINTENANCE_MODE=1 / 0 in env overrides the database.
import { SB_KEY, SB_URL } from "./auth";

export const BYPASS_COOKIE = "ss_mb";
let cached: { on: boolean; at: number } | null = null;
const TTL_MS = 15_000;

export async function maintenanceOn(): Promise<boolean> {
  const env = process.env.MAINTENANCE_MODE;
  if (env === "1") return true;
  if (env === "0") return false;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.on;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/site_settings?key=eq.maintenance&select=value`, {
      headers: { apikey: SB_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) throw new Error(String(r.status));
    const rows = (await r.json()) as { value: unknown }[];
    const on = rows[0]?.value === true;
    cached = { on, at: Date.now() };
    return on;
  } catch {
    // Supabase unreachable: keep the last known state (live if never read).
    return cached?.on ?? false;
  }
}

// Owner preview while in maintenance: open any page with ?preview=<MAINTENANCE_BYPASS> once.
export function bypassToken(): string {
  const t = process.env.MAINTENANCE_BYPASS || "";
  return t.length >= 12 ? t : "";
}
