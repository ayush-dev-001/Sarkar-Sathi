// "Mujhe call karo": ask ElevenLabs to call the user's phone through the imported number.
// TELEPHONY_PROVIDER = "exotel" (Indian +91 ExoPhone) or "twilio".
import { NextResponse } from "next/server";
import { callerFrom, sbRest } from "@/lib/auth";
import { userLimit } from "@/lib/ratelimit";

// Simple in-memory guard so a public demo can't be used to dial numbers in a loop.
// (Resets when the server restarts; good enough for a hackathon demo.)
const lastCall = new Map<string, number>();
let callsToday = 0;
let day = new Date().toDateString();

export async function POST(req: Request) {
  const { ELEVENLABS_API_KEY: key, ELEVENLABS_AGENT_ID: agent, ELEVENLABS_PHONE_NUMBER_ID: phoneId } = process.env;
  if (!key || !agent || !phoneId) {
    return NextResponse.json({ error: "Calling is not configured yet (agent or phone number id missing)." }, { status: 503 });
  }
  const caller = callerFrom(req);
  if (!caller) return NextResponse.json({ error: "login_required" }, { status: 401 });
  // The number to dial comes from the signed-in user's saved profile, never from the request body.
  const pr = await sbRest(`profiles?select=phone&id=eq.${encodeURIComponent(caller.uid)}`, caller.at);
  const saved = pr.ok ? (await pr.json().catch(() => []))[0] : null;
  const digits = String(saved?.phone || "");
  if (!/^[6-9]\d{9}$/.test(digits)) return NextResponse.json({ error: "Please give a valid 10-digit Indian mobile number." }, { status: 400 });

  // Telecom trial: only verified numbers can receive calls. ALLOWED_CALL_NUMBERS = comma-separated 10-digit numbers.
  const allowed = String(process.env.ALLOWED_CALL_NUMBERS || "").split(",").map((x) => x.replace(/\D/g, "").slice(-10)).filter(Boolean);
  if (allowed.length && !allowed.includes(digits)) {
    return NextResponse.json({ error: "trial_number_not_allowed", code: "not_allowed" }, { status: 403 });
  }

  // Count only real attempts (valid, allowed number) against the per-user daily cap.
  if (!(await userLimit(caller, "call", 86400, Number(process.env.CALLS_PER_USER_PER_DAY || 10)))) {
    return NextResponse.json({ error: "Aaj ki call limit poori ho gayi." }, { status: 429 });
  }

  const now = Date.now();
  if (new Date().toDateString() !== day) { day = new Date().toDateString(); callsToday = 0; }
  if (now - (lastCall.get(digits) || 0) < 60_000) return NextResponse.json({ error: "Ek minute baad dobara try kijiye." }, { status: 429 });
  if (callsToday >= Number(process.env.MAX_CALLS_PER_DAY || 40)) return NextResponse.json({ error: "Aaj ki demo call limit poori ho gayi." }, { status: 429 });

  const provider = (process.env.TELEPHONY_PROVIDER || "exotel").toLowerCase() === "twilio" ? "twilio" : "exotel";
  const res = await fetch(`https://api.elevenlabs.io/v1/convai/${provider}/outbound-call`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "xi-api-key": key },
    body: JSON.stringify({ agent_id: agent, agent_phone_number_id: phoneId, to_number: `+91${digits}` }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("ElevenLabs outbound call failed", res.status, detail.slice(0, 500));
    // Short, non-secret reason so the demo screen shows what went wrong.
    let reason = "";
    try { const j = JSON.parse(detail); reason = j?.detail?.message || j?.detail?.status || j?.message || (typeof j?.detail === "string" ? j.detail : ""); } catch { reason = detail.slice(0, 120); }
    const hint = res.status === 404 ? " (ELEVENLABS_PHONE_NUMBER_ID ya AGENT_ID galat/purani hai?)" : res.status === 401 ? " (ELEVENLABS_API_KEY galat hai?)" : "";
    return NextResponse.json({ error: `Call shuru nahi ho payi: ElevenLabs ${res.status}${reason ? " - " + String(reason).slice(0, 160) : ""}${hint}` }, { status: 502 });
  }
  lastCall.set(digits, now);
  callsToday++;
  return NextResponse.json({ ok: true });
}
