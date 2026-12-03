// Shared Gemini caller with model fallback (model names get retired over time) and overload retry.
/* eslint-disable @typescript-eslint/no-explicit-any */

const MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-flash-lite-latest", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-2.5-flash-lite"].filter(
  (m, i, a) => !!m && a.indexOf(m) === i
) as string[];
const urlFor = (m: string) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
let workingModel: string | null = null;
// Thinking settings differ between model families; remember what each model accepted.
const THINKING: Record<string, Record<string, unknown> | null>[] = [{ t: { thinkingBudget: 0 } }, { t: { thinkingLevel: "low" } }, { t: null }];
const acceptedThinking: Record<string, number> = {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type GeminiResult = { data?: any; error?: string; model?: string };

// body: a generateContent request body WITHOUT generationConfig.thinkingConfig (added here)
export async function geminiGenerate(body: Record<string, any>): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { error: "GEMINI_API_KEY is not set on the server" };
  const tried: string[] = [];
  let lastErr = "";

  for (let round = 0; round < 2; round++) {
    if (round === 1) await sleep(1200); // every model busy: wait once and retry
    const order = workingModel ? [workingModel, ...MODELS.filter((m) => m !== workingModel)] : MODELS;
    for (const m of order) {
      const start = acceptedThinking[m] ?? 0;
      for (let v = start; v < THINKING.length; v++) {
        const tc = THINKING[v].t;
        const gc = { ...(body.generationConfig || {}), ...(tc ? { thinkingConfig: tc } : {}) };
        let res: Response;
        try {
          res = await fetch(urlFor(m), {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({ ...body, generationConfig: gc }),
            signal: AbortSignal.timeout(20000),
          });
        } catch (e) {
          lastErr = `Gemini timeout/network (${m}): ${(e as Error).message}`;
          tried.push(`${m}=timeout`);
          if (workingModel === m) workingModel = null;
          break;
        }
        if (res.ok) {
          workingModel = m;
          acceptedThinking[m] = v;
          return { data: await res.json(), model: m };
        }
        const detail = await res.text().catch(() => "");
        let msg = detail.slice(0, 200);
        try {
          msg = JSON.parse(detail)?.error?.message || msg;
        } catch {
          /* keep text */
        }
        lastErr = `Gemini ${res.status} (${m}): ${msg}`;
        tried.push(`${m}/${v}=${res.status}:${String(msg).slice(0, 90)}`);
        console.error(lastErr);
        if (res.status === 401 || res.status === 403 || /api key/i.test(msg)) return { error: lastErr };
        if (res.status === 400 && /think/i.test(msg)) continue; // try the next thinking setting on this model
        if (res.status === 503 || res.status === 429 || res.status === 500) {
          if (workingModel === m) workingModel = null;
        }
        break; // next model
      }
    }
  }
  return { error: `${lastErr || "Gemini: no model available"} [tried: ${tried.join(" | ")}]` };
}

export function textOf(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.map((p: any) => p.text || "").join("").trim();
}
