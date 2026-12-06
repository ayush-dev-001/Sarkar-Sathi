// Tiny input validation helpers (no dependencies). Every API reads untrusted JSON through these.
export class BadInput extends Error {}

export async function readJson(req: Request, maxBytes = 64_000): Promise<Record<string, unknown>> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) throw new BadInput("Request too large");
  const text = await req.text();
  if (text.length > maxBytes) throw new BadInput("Request too large");
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error();
    return v as Record<string, unknown>;
  } catch {
    throw new BadInput("Invalid JSON");
  }
}

export function str(v: unknown, { max = 200, min = 0, pattern, field = "value" }: { max?: number; min?: number; pattern?: RegExp; field?: string } = {}): string {
  if (typeof v !== "string") throw new BadInput(`${field} must be text`);
  const s = v.trim();
  if (s.length < min || s.length > max) throw new BadInput(`${field} has a bad length`);
  if (pattern && !pattern.test(s)) throw new BadInput(`${field} is not valid`);
  return s;
}

export function optStr(v: unknown, opts: Parameters<typeof str>[1] = {}): string | undefined {
  return v === undefined || v === null || v === "" ? undefined : str(v, opts);
}

export function oneOf<T extends string>(v: unknown, options: readonly T[], fallback: T): T {
  return typeof v === "string" && (options as readonly string[]).includes(v) ? (v as T) : fallback;
}

export const EMAIL_RE = /^[^\s@<>()]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
export const PHONE_RE = /^[6-9]\d{9}$/;
export const LANGS = ["hi", "en", "te"] as const;
