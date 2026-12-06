/* eslint-disable @typescript-eslint/no-explicit-any */
// Website chat: Gemini with function calling over the same tools the phone agent uses.
// Returns the reply text plus "cards" (checklist, nearby centres) for the UI to render.
import { NextResponse } from "next/server";
import { runTool } from "@/lib/tools";
import { geminiGenerate } from "@/lib/gemini";
import specs from "@/lib/tool-specs.json";
import prompt from "@/lib/agent-prompt.json";
import { limit, envNum, userLimit } from "@/lib/ratelimit";
import { callerFrom } from "@/lib/auth";
import { BadInput, readJson } from "@/lib/validate";

export const maxDuration = 60;

type Msg = { role: "user" | "saathi"; text: string };
type Part = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; functionResponse?: unknown };
type Content = { role: "user" | "model"; parts: Part[] };
type Card = { type: "checklist" | "centres"; data: unknown };

const LANG_RULE: Record<string, string> = {
  hi: "Hindi. Write in Devanagari script (simple Hindi, common English words like passport/CSC are fine).",
  en: "English.",
  te: "Telugu. Write in Telugu script (simple everyday Telugu; words like passport/CSC can stay in English).",
};

const functionDeclarations = specs.tools.map((t) => ({
  name: t.name,
  description: t.description,
  parameters: { type: "object", properties: t.parameters, ...(t.required?.length ? { required: t.required } : {}) },
}));

const CARD_RULE =
  "\n\nWEBSITE CARDS: On the website, results of build_checklist and find_nearest_centre are ALSO shown to the user as a card with Print and Share buttons. So after calling build_checklist, keep your text short (2-3 sentences) and say the full checklist is in the card below. When the user has finished understanding a service (eligibility + fee + documents), call build_checklist so they get the card.";

const SLOW_DOWN: Record<"minute" | "day", Record<string, string>> = {
  minute: { hi: "आप बहुत जल्दी-जल्दी संदेश भेज रहे हैं। एक मिनट रुककर फिर पूछिए।", en: "You're sending messages very fast. Please wait a minute and ask again.", te: "మీరు చాలా వేగంగా సందేశాలు పంపుతున్నారు. ఒక నిమిషం ఆగి మళ్ళీ అడగండి." },
  day: { hi: "आज के लिए इस डेमो की सीमा पूरी हो गई है। कृपया कल फिर आइए।", en: "This demo has reached today's limit. Please come back tomorrow.", te: "ఈ డెమో ఈరోజు పరిమితి పూర్తయింది. దయచేసి రేపు మళ్ళీ రండి." },
};

export async function POST(req: Request) {
  const caller = callerFrom(req);
  if (!caller) return NextResponse.json({ error: "login_required" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await readJson(req, 80_000);
  } catch (e) {
    if (e instanceof BadInput) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
  // Only well-formed messages; anything else is dropped.
  const msgs: Msg[] = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m: any) => m && (m.role === "user" || m.role === "saathi") && typeof m.text === "string")
    .slice(-20)
    .map((m: any) => ({ role: m.role, text: m.text }));
  const rawP = (body.profile && typeof body.profile === "object" ? body.profile : {}) as Record<string, unknown>;
  // Profile values go into the system prompt, so keep them short and plain (no prompt injection through the name field).
  const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[^\p{L}\p{M} .'-]/gu, "").trim().slice(0, max) : "");
  const p = { name: clean(rawP.name, 40), state: clean(rawP.state, 30), lang: typeof rawP.lang === "string" ? rawP.lang : "hi" };
  const lang = p.lang && LANG_RULE[p.lang] ? p.lang : "hi";
  const lim = limit(req, "chat", 10, envNum("CHAT_PER_IP_PER_DAY", 150), envNum("CHAT_MAX_PER_DAY", 3000));
  if (lim) return NextResponse.json({ reply: SLOW_DOWN[lim === "minute" ? "minute" : "day"][lang] || SLOW_DOWN.day.hi });
  if (!(await userLimit(caller, "chat", 3600, envNum("CHAT_PER_USER_PER_HOUR", 60))))
    return NextResponse.json({ reply: SLOW_DOWN.day[lang] || SLOW_DOWN.day.hi });
  const system =
    prompt.system +
    CARD_RULE +
    `\n\nUSER PROFILE (from login, may be empty): name=${p.name || "-"}, state=${p.state || "-"}. You may use the state for eligibility; still confirm age and other facts by asking.` +
    `\n\nWEBSITE CHAT LANGUAGE: Reply in ${LANG_RULE[lang]} If the user clearly writes in another language, follow the user.`;

  const contents: Content[] = msgs
    .filter((m) => m.text?.trim())
    .map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: String(m.text).slice(0, 1500) }] }));
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length) return NextResponse.json({ reply: "…" });

  const cards: Card[] = [];
  for (let step = 0; step < 6; step++) {
    const r = await geminiGenerate({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      tools: [{ functionDeclarations }],
      generationConfig: { temperature: 0.3 },
    });
    if (r.error) {
      console.error("chat:", r.error);
      return NextResponse.json({ error: "busy", debug: r.error.slice(0, 600) }, { status: 502 });
    }
    const content: Content | undefined = r.data?.candidates?.[0]?.content;
    if (!content?.parts?.length) break;
    contents.push({ role: "model", parts: content.parts });

    const calls = content.parts.filter((x) => x.functionCall);
    if (!calls.length) {
      const reply = content.parts.map((x) => x.text || "").join("").trim();
      return NextResponse.json({ reply: reply || "…", cards, model: r.model });
    }
    const responses: Part[] = [];
    for (const c of calls) {
      const name = c.functionCall!.name;
      const result = runTool(name, c.functionCall!.args || {}) as any;
      if (!result?.error) {
        if (name === "build_checklist") cards.push({ type: "checklist", data: result });
        if (name === "find_nearest_centre" && result?.centres?.length) cards.push({ type: "centres", data: result });
      }
      const id = (c.functionCall as { id?: string }).id;
      responses.push({ functionResponse: { ...(id ? { id } : {}), name, response: { result } } as Part["functionResponse"] });
    }
    contents.push({ role: "user", parts: responses });
  }
  return NextResponse.json({ reply: "Maaf kijiye, main abhi yeh poora nahi kar paya. Kya aap sawaal thoda alag tarike se pooch sakte hain?", cards });
}
