// Makes the demo video's Hindi voiceover (one clip per scene) + a soft background track with ElevenLabs.
// Run from the project root:   node scripts/voiceover.mjs
// Reads ELEVENLABS_API_KEY from .env.local (never printed). Writes demo/vo/*.mp3
// Optional env: VO_VOICE_ID (use this exact voice), VO_SKIP_MUSIC=1
import fs from "node:fs";
import path from "node:path";

const env = { ...process.env };
try {
  for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  console.error("Could not read .env.local — run this from the sarkari-saathi folder.");
  process.exit(1);
}
const KEY = env.ELEVENLABS_API_KEY;
if (!KEY) {
  console.error("ELEVENLABS_API_KEY is missing in .env.local");
  process.exit(1);
}
const API = "https://api.elevenlabs.io";
const H = { "xi-api-key": KEY, "Content-Type": "application/json" };
const OUT = path.join("demo", "vo");
fs.mkdirSync(OUT, { recursive: true });

// Scene lines. Each must fit its scene length (seconds in brackets).
const LINES = {
  problem: "पासपोर्ट हो, आयुष्मान कार्ड हो, या पीएम-किसान... सरकारी फ़ीस तय है. पर दलाल की नहीं.", // 6.5
  intro: "मिलिए, सरकारी साथी से. आपकी भाषा में, आपका गाइड.", // 4.5
  landing:
    "कौन सी योजना आपके लिए है, सरकारी फ़ीस कितनी है, कौन से कागज़ लगेंगे, और नज़दीकी सी-एस-सी कहाँ है... सब एक ही बातचीत में. और अगर वेबसाइट चलानी नहीं आती, तो कोई बात नहीं. साथी आपको सीधे फ़ोन कर सकता है.", // 21
  saathi:
    "हिंदी, इंग्लिश या तेलुगु में, बोलिए या लिखिए. पासपोर्ट पूछा, तो साथी ने सरकारी फ़ीस बताई, और साफ़ चेतावनी भी, कि इससे ज़्यादा कोई माँगे, तो वो सरकारी नहीं है. साथ में कागज़ों की चेकलिस्ट, और नज़दीकी केंद्र. प्रिंट कीजिए, या WhatsApp पर भेज दीजिए.", // 18.5
  doc: "कौन सा कागज़ चलेगा, समझ नहीं आ रहा? बस फ़ोटो लीजिए. जेमिनाई विज़न बताता है, आधार पते का प्रमाण है, पर जन्मतिथि का नहीं. फ़ोटो सेव नहीं होती.", // 11.8
  call: "स्मार्टफ़ोन नहीं है? साथी एक आम फ़ोन कॉल पर, बिल्कुल ऐसे ही बात करता है.", // 8
  gemini: "बातचीत जेमिनाई संभालता है. पर फ़ीस, नियम और केंद्र, सब जाँचे हुए डेटा से आते हैं. साथी अपने मन से कुछ नहीं बताता.", // 9
  end: "दलाल नहीं... साथी.", // 5
};

async function j(url, init) {
  const r = await fetch(url, init);
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
}

async function pickVoice() {
  if (env.VO_VOICE_ID) return { id: env.VO_VOICE_ID, name: "VO_VOICE_ID" };
  // 1) A warm Hindi narrator from the ElevenLabs voice library, added to your account
  try {
    const q = new URLSearchParams({ language: "hi", use_cases: "narrative_story", page_size: "20", sort: "usage_character_count_1y" });
    const lib = await j(`${API}/v1/shared-voices?${q}`, { headers: H });
    const cands = (lib.voices || []).filter((v) => v.free_users_allowed !== false).slice(0, 6);
    for (const v of cands) {
      try {
        const mine = await j(`${API}/v2/voices?search=${encodeURIComponent(v.name)}`, { headers: H });
        const have = (mine.voices || []).find((x) => x.voice_id === v.voice_id || x.name === `SS ${v.name}`);
        if (have) return { id: have.voice_id, name: v.name };
        const added = await j(`${API}/v1/voices/add/${v.public_owner_id}/${v.voice_id}`, { method: "POST", headers: H, body: JSON.stringify({ new_name: `SS ${v.name}` }) });
        return { id: added.voice_id || v.voice_id, name: v.name };
      } catch (e) {
        console.log(`  (skipped library voice ${v.name}: ${String(e.message).slice(0, 80)})`);
      }
    }
  } catch (e) {
    console.log("  (voice library not available:", String(e.message).slice(0, 80), ")");
  }
  // 2) The voice your phone agent already uses
  try {
    if (env.ELEVENLABS_AGENT_ID) {
      const a = await j(`${API}/v1/convai/agents/${env.ELEVENLABS_AGENT_ID}`, { headers: H });
      const id = a?.conversation_config?.tts?.voice_id;
      if (id) return { id, name: "agent voice" };
    }
  } catch {}
  // 3) Any voice on the account
  const mine = await j(`${API}/v2/voices?page_size=10`, { headers: H });
  return { id: mine.voices[0].voice_id, name: mine.voices[0].name };
}

const voice = await pickVoice();
console.log(`Voice: ${voice.name} (${voice.id})`);

for (const [scene, text] of Object.entries(LINES)) {
  const r = await fetch(`${API}/v1/text-to-speech/${voice.id}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: H,
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      language_code: "hi",
      voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    }),
  });
  if (!r.ok) {
    console.error(`TTS failed for ${scene}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    process.exit(1);
  }
  const buf = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync(path.join(OUT, `${scene}.mp3`), buf);
  console.log(`  ${scene}.mp3  ${(buf.length / 1024).toFixed(0)} KB`);
}

if (!env.VO_SKIP_MUSIC) {
  try {
    const r = await fetch(`${API}/v1/music?output_format=mp3_44100_128`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({
        prompt:
          "Warm, hopeful Indian instrumental background for a product demo: soft sitar and santoor melody over gentle tabla and light ambient pads, calm and optimistic, no vocals, steady low volume, 92 bpm",
        music_length_ms: 90000,
        force_instrumental: true,
      }),
    });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
    const buf = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(path.join(OUT, "music.mp3"), buf);
    console.log(`  music.mp3  ${(buf.length / 1024).toFixed(0)} KB`);
  } catch (e) {
    console.log("  (music not made — probably not on your plan; Claude will add a soft background instead):", String(e.message).slice(0, 120));
  }
}
console.log("Done. Files are in demo/vo — tell Claude to mix them into the video.");
