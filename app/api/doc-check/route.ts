// Gemini Vision "Document Check": classify a document photo, map it to verified rules.
// The image is processed in memory for this one request and never stored or logged.
import { NextResponse } from "next/server";
import { geminiGenerate, textOf } from "@/lib/gemini";
import { limit, envNum, userLimit } from "@/lib/ratelimit";
import { callerFrom } from "@/lib/auth";
import { BadInput, readJson } from "@/lib/validate";

export const maxDuration = 60;
import { CLASSIFY_PROMPT, CLASSIFY_SCHEMA, verdictFor } from "@/lib/doccheck";

export async function POST(req: Request) {
  if (limit(req, "doc", 4, envNum("DOC_PER_IP_PER_DAY", 30), envNum("DOC_MAX_PER_DAY", 500))) return NextResponse.json({ error: "Too many photos. Please wait and try later." }, { status: 429 });
  const caller = callerFrom(req);
  if (!caller) return NextResponse.json({ error: "login_required" }, { status: 401 });
  if (!(await userLimit(caller, "doc", 86400, envNum("DOC_PER_USER_PER_DAY", 20)))) return NextResponse.json({ error: "Too many photos today. Please try tomorrow." }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await readJson(req, 4_200_000);
  } catch (e) {
    if (e instanceof BadInput) return NextResponse.json({ error: "Photo is too large." }, { status: 413 });
    throw e;
  }
  const m = String(body.image || "").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return NextResponse.json({ error: "Please send a JPG/PNG/WebP photo." }, { status: 400 });
  if (m[2].length > 4_000_000) return NextResponse.json({ error: "Photo is too large." }, { status: 413 });

  const r = await geminiGenerate({
    contents: [{ role: "user", parts: [{ inlineData: { mimeType: m[1], data: m[2] } }, { text: CLASSIFY_PROMPT }] }],
    generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: CLASSIFY_SCHEMA },
  });
  if (r.error) {
    console.error("doc-check:", r.error);
    return NextResponse.json({ error: "busy", debug: r.error.slice(0, 600) }, { status: 502 });
  }

  let parsed: { doc_type?: string; readable?: boolean; exact_dob_visible?: boolean | null } = {};
  try {
    parsed = JSON.parse(textOf(r.data));
  } catch {
    parsed = { doc_type: "unclear", readable: false };
  }
  return NextResponse.json({ verdict: verdictFor(String(parsed.doc_type || "unclear"), parsed.readable !== false, parsed.exact_dob_visible ?? null), model: r.model });
}
