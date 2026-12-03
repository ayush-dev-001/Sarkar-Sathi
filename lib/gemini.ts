// Shared Gemini caller with model fallback (model names get retired over time).
/* eslint-disable @typescript-eslint/no-explicit-any */

const MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3-flash-preview"].filter(Boolean) as string[];
const urlFor = (m: string) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
let workingModel: string | null = null;

export type GeminiResult = { data?: any; error?: string; model?: string };

// body: a generateContent request body WITHOUT generationConfig.thinkingConfig (added/removed here)
export async function geminiGenerate(body: Record<string, any>): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { error: "GEMINI_API_KEY server par set nahi hai (Vercel env)" };
  const order = workingModel ? [workingModel, ...MODELS.filter((m) => m !== workingModel)] : MODELS;
  const tried: string[] = [];
  let lastErr = "";
  for (const m of order) {
    for (const thinkingOff of [true, false]) {
      const gc = { ...(body.generationConfig || {}), ...(thinkingOff ? { thinkingConfig: { thinkingBudget: 0 } } : {}) };
      const res = await fetch(urlFor(m), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ ...body, generationConfig: gc }),
      });
      if (res.ok) {
        workingModel = m;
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
      tried.push(`${m}=${res.status}`);
      console.error(lastErr);
      if (res.status === 401 || res.status === 403 || res.status === 429 || /api key/i.test(msg)) return { error: lastErr };
      if (res.status === 400 && /thinking/i.test(msg) && thinkingOff) continue; // retry this model without thinkingConfig
      break;
    }
  }
  return { error: `${lastErr || "Gemini: no model available"} [tried: ${tried.join(", ")}]` };
}

export function textOf(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.map((p: any) => p.text || "").join("").trim();
}
