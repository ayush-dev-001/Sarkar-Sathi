// Diagnostics: which Gemini models work for this key, and how fast. Never returns the key.
// Open /api/health?check=gemini&token=<HEALTH_TOKEN>   (makes ~40 tiny Gemini calls)
import { NextResponse } from "next/server";
import specs from "@/lib/tool-specs.json";

const decls = (drop?: string) =>
  specs.tools
    .filter((t) => t.name !== drop)
    .map((t) => ({ name: t.name, description: t.description, parameters: { type: "object", properties: t.parameters, ...(t.required?.length ? { required: t.required } : {}) } }));

const CANDIDATES = [process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3-flash-preview", "gemini-2.5-flash-lite"].filter(Boolean) as string[];
const VARIANTS: Record<string, Record<string, unknown> | null> = {
  plain: null,
  budget0: { thinkingBudget: 0 },
  level_low: { thinkingLevel: "low" },
  level_minimal: { thinkingLevel: "minimal" },
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const base = {
    gemini_key_set: !!process.env.GEMINI_API_KEY,
    gemini_model_env: process.env.GEMINI_MODEL || null,
    elevenlabs_key_set: !!process.env.ELEVENLABS_API_KEY,
    agent_id_set: !!process.env.ELEVENLABS_AGENT_ID,
    phone_id_set: !!process.env.ELEVENLABS_PHONE_NUMBER_ID,
    call_allowlist_count: String(process.env.ALLOWED_CALL_NUMBERS || "").split(",").filter((x) => x.trim()).length,
  };
  // The model check makes ~40 Gemini calls, so it only runs with the secret HEALTH_TOKEN (unset = disabled).
  const token = process.env.HEALTH_TOKEN;
  if (url.searchParams.get("check") !== "gemini" || !process.env.GEMINI_API_KEY || !token || url.searchParams.get("token") !== token) return NextResponse.json(base);

  const key = process.env.GEMINI_API_KEY;
  const out: Record<string, Record<string, string>> = {};
  await Promise.all(
    CANDIDATES.flatMap((m) =>
      Object.entries(VARIANTS).map(async ([v, tc]) => {
        const t = Date.now();
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Say OK" }] }], generationConfig: { maxOutputTokens: 20, ...(tc ? { thinkingConfig: tc } : {}) } }),
            signal: AbortSignal.timeout(25000),
          });
          const txt = await r.text();
          let msg = "";
          try { msg = r.ok ? "ok" : JSON.parse(txt)?.error?.message || txt.slice(0, 120); } catch { msg = txt.slice(0, 120); }
          (out[m] ||= {})[v] = `${r.status} ${Date.now() - t}ms ${String(msg).slice(0, 140)}`;
        } catch (e) {
          (out[m] ||= {})[v] = `ERR ${Date.now() - t}ms ${(e as Error).message}`;
        }
      })
    )
  );
  // Same request shape as the chat (tools + system prompt) on the cheap models, to find "invalid argument" causes
  const tools: Record<string, string> = {};
  const TOOL_MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-flash-lite-latest"].filter(Boolean) as string[];
  const SHAPES: Record<string, Record<string, unknown>> = {
    tools_budget0: { tools: [{ functionDeclarations: decls() }], generationConfig: { temperature: 0.3, thinkingConfig: { thinkingBudget: 0 } } },
    tools_plain: { tools: [{ functionDeclarations: decls() }], generationConfig: { temperature: 0.3 } },
    tools_no_find_schemes: { tools: [{ functionDeclarations: decls("find_schemes") }], generationConfig: { temperature: 0.3 } },
    tools_level_low: { tools: [{ functionDeclarations: decls() }], generationConfig: { temperature: 0.3, thinkingConfig: { thinkingLevel: "low" } } },
  };
  await Promise.all(
    TOOL_MODELS.flatMap((m) =>
      Object.entries(SHAPES).map(async ([name, shape]) => {
        const t = Date.now();
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({ systemInstruction: { parts: [{ text: "You help with passports." }] }, contents: [{ role: "user", parts: [{ text: "passport fee for a 30 year old?" }] }], ...shape }),
            signal: AbortSignal.timeout(25000),
          });
          const txt = await r.text();
          let msg = "";
          try { msg = r.ok ? (JSON.parse(txt)?.candidates?.[0]?.content?.parts?.[0]?.functionCall ? "ok (called a tool)" : "ok (text)") : JSON.parse(txt)?.error?.message || txt.slice(0, 160); } catch { msg = txt.slice(0, 160); }
          tools[`${m} ${name}`] = `${r.status} ${Date.now() - t}ms ${String(msg).slice(0, 220)}`;
        } catch (e) {
          tools[`${m} ${name}`] = `ERR ${Date.now() - t}ms ${(e as Error).message}`;
        }
      })
    )
  );
  return NextResponse.json({ ...base, models: out, with_tools: tools });
}
