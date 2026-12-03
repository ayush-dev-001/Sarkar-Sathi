// Website chat: Gemini with function calling over the same tools the phone agent uses.
import { NextResponse } from "next/server";
import { runTool } from "@/lib/tools";
import specs from "@/lib/tool-specs.json";
import prompt from "@/lib/agent-prompt.json";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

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
  if (!key) return NextResponse.json({ reply: "Server par GEMINI_API_KEY set nahi hai." }, { status: 500 });

  const body = (await req.json().catch(() => ({}))) as { messages?: Msg[]; profile?: { name?: string; state?: string; lang?: string } };
  const msgs = (body.messages || []).slice(-20);
  const p = body.profile || {};
  const profileLine = `\n\nUSER PROFILE (from login, may be empty): name=${p.name || "-"}, state=${p.state || "-"}, preferred language=${p.lang === "en" ? "English" : "Hindi/Hinglish"}. You may use the state for eligibility; still confirm age and other facts by asking.`;

  const contents: Content[] = msgs
    .filter((m) => m.text?.trim())
    .map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] }));
  // Gemini needs the conversation to start with a user turn
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length) return NextResponse.json({ reply: "Kuch poochiye, main madad karunga." });

  for (let step = 0; step < 6; step++) {
    const res = await fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt.system + profileLine }] },
        contents,
        tools: [{ functionDeclarations }],
        generationConfig: { temperature: 0.3, thinkingConfig: { thinkingBudget: 0 } },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("Gemini error", res.status, detail.slice(0, 500));
      return NextResponse.json({ reply: "Abhi jawab dene mein dikkat aa rahi hai. Thodi der baad dobara koshish kijiye." }, { status: 502 });
    }
    const data = await res.json();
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
