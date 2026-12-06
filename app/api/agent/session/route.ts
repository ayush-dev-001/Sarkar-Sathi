// Gives the browser a short-lived credential to talk to the ElevenLabs agent (the API key never leaves the server).
import { NextResponse } from "next/server";
import { limit, envNum, userLimit } from "@/lib/ratelimit";
import { callerFrom } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const caller = callerFrom(req);
  if (!caller) return NextResponse.json({ error: "login_required" }, { status: 401 });
  if (!(await userLimit(caller, "voice", 86400, envNum("VOICE_PER_USER_PER_DAY", 10))))
    return NextResponse.json({ error: "Voice limit reached for today, please use text chat" }, { status: 429 });
  if (limit(req, "voice", 3, envNum("VOICE_PER_IP_PER_DAY", 15), envNum("VOICE_MAX_PER_DAY", 200)))
    return NextResponse.json({ error: "Voice limit reached, please use text chat or try later" }, { status: 429 });
  const key = process.env.ELEVENLABS_API_KEY;
  const agent = process.env.ELEVENLABS_AGENT_ID;
  if (!key || !agent) return NextResponse.json({ error: "ELEVENLABS_API_KEY / ELEVENLABS_AGENT_ID not set on the server" }, { status: 503 });

  const headers = { "xi-api-key": key };
  // WebRTC token (preferred for voice)
  const tok = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${encodeURIComponent(agent)}`, { headers, cache: "no-store" });
  if (tok.ok) {
    const j = await tok.json().catch(() => ({}));
    if (j?.token) return NextResponse.json({ conversationToken: j.token });
  }
  // WebSocket signed URL (fallback)
  const su = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent)}`, { headers, cache: "no-store" });
  if (su.ok) {
    const j = await su.json().catch(() => ({}));
    if (j?.signed_url) return NextResponse.json({ signedUrl: j.signed_url });
  }
  const detail = await su.text().catch(() => "");
  console.error("agent session failed", tok.status, su.status, detail.slice(0, 300));
  return NextResponse.json({ error: `ElevenLabs ${tok.status}/${su.status}` }, { status: 502 });
}
