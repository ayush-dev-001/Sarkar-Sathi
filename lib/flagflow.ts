// Server/Edge only. A site-wide switch must work before a visitor signs in.
// Bulk evaluation distinguishes a missing flag from an explicit false.
export async function readMaintenanceFlag(token: string): Promise<boolean> {
  const response = await fetch("https://flagflow.onrender.com/v1/flags/evaluate?userId=sarkari_saathi", {
    headers: { "x-api-key": token },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("FlagFlow HTTP " + response.status);
  const result = await response.json();
  const value = result?.flags?.maintenance_mode;
  if (typeof value !== "boolean") throw new Error("Missing maintenance_mode flag");
  return value;
}
