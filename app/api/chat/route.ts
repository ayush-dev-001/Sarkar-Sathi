/* eslint-disable @typescript-eslint/no-explicit-any */
// Website chat: Gemini with function calling over the same tools the phone agent uses.
import { NextResponse } from "next/server";
import { runTool } from "@/lib/tools";
import specs from "@/lib/tool-specs.json";
import prompt from "@/lib/agent-prompt.json";

// Try the configured model first, then newer/older Flash models (names get deprecated over time).
const MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3-flash-preview"].filter(Boolean) as string[];
const urlFor = (m: string) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
let workingModel: string | null = null;
const LANG_RULE: Record<string, string> = {
  hi: "Hindi. Write in Devanagari script (simple Hindi, common English words like passport/CSC are fine).",
  en: "English.",
  te: "Telugu. Write in Telugu script (simple everyday Telugu; words like passport/CSC can stay in English).",
};

type Msg = { role: "user" | "saathi"; text: string };
type Part = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; functionResponse?: unknown };
type Content = { role: "user" | "model"; parts: Part[] };

const functionDeclarations = specs.tools.map((t) => ({
  name: t.name,
  description: t.description,
  parameters: { type: "object", properties: t.parameters, required: t.required },
}));

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "GEMINI_API_KEY server par set nahi hai (Vercel env)" }, { status: 500 });

  const body = (await req.json().catch(() => ({}))) as { messages?: Msg[]; profile?: { name?: string; state?: string; lang?: string } };
  const msgs = (body.messages || []).slice(-20);
  const p = body.profile || {};
  const profileLine = `\n\nUSER PROFILE (from login, may be empty): name=${p.name || "-"}, state=${p.state || "-"}, preferred language=${p.lang || "hi"}. You may use the state for eligibility; still confirm age and other facts by asking.\n\nWEBSITE CHAT LANGUAGE: Reply in ${LANG_RULE[p.lang || "hi"] || LANG_RULE.hi} If the user clearly writes in another language, follow the user.`;

  const contents: Content[] = msgs
    .filter((m) => m.text?.trim())
    .map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] }));
  // Gemini needs the conversation to start with a user turn
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length) return NextResponse.json({ reply: "Kuch poochiye, main madad karunga." });

  const reqBody = (withThinkingOff: boolean) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: prompt.system + profileLine }] },
      contents,
      tools: [{ functionDeclarations }],
      generationConfig: { temperature: 0.3, ...(withThinkingOff ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
    });

  // One Gemini call, falling back across model names (404 / "not found" / unsupported config).
  async function gemini(): Promise<{ data?: any; error?: string }> {
    const order = workingModel ? [workingModel, ...MODELS.filter((m) => m !== workingModel)] : MODELS;
    let lastErr = "";
    const tried: string[] = [];
    for (const m of order) {
      for (const thinkingOff of [true, false]) {
        const res = await fetch(urlFor(m), { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key! }, body: reqBody(thinkingOff) });
        if (res.ok) {
          workingModel = m;
          return { data: await res.json() };
        }
        const detail = await res.text().catch(() => "");
        let msg = detail.slice(0, 200);
        try { msg = JSON.parse(detail)?.error?.message || msg; } catch { /* keep text */ }
        lastErr = `Gemini ${res.status} (${m}): ${msg}`;
        tried.push(`${m}=${res.status}`);
        console.error(lastErr);
        if (res.status === 401 || res.status === 403 || res.status === 429 || /api key/i.test(msg)) return { error: lastErr }; // key / quota problem: other models won't help
        if (res.status === 400 && /thinking/i.test(msg) && thinkingOff) continue; // retry same model without thinkingConfig
        break; // try the next model
      }
    }
    return { error: `${lastErr || "Gemini: no model available"} [tried: ${tried.join(", ")}]` };
  }

  for (let step = 0; step < 6; step++) {
    const r = await gemini();
    if (r.error) return NextResponse.json({ error: r.error }, { status: 502 });
    const data = r.data;
    const content: Content | undefined = data?.candidates?.[0]?.content;
    if (!content?.parts?.length) break;
    contents.push({ role: "model", parts: content.parts });

    const calls = content.parts.filter((x) => x.functionCall);
    if (!calls.length) {
      const reply = content.parts.map((x) => x.text || "").join("").trim();
      return NextResponse.json({ reply: reply || "Maaf kijiye, phir se bataiye?" });
    }
    contents.push({
      role: "user",
      parts: calls.map((c) => ({
        functionResponse: { name: c.functionCall!.name, response: { result: runTool(c.functionCall!.name, c.functionCall!.args || {}) } },
      })),
    });
  }
  return NextResponse.json({ reply: "Maaf kijiye, main abhi yeh poora nahi kar paya. Kya aap sawaal thoda alag tarike se pooch sakte hain?" });
}
