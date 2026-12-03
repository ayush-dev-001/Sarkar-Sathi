// Creates (or updates) the Sarkari Saathi voice agent on ElevenLabs, with webhook tools
// pointing at this app's /api/tools/* routes.
//
// Usage (from the project folder):
//   node scripts/create-agent.mjs
//
// Needs in .env.local:
//   ELEVENLABS_API_KEY   (written by `npx @elevenlabs/cli onboard init`)
//   TOOLS_BASE_URL       public https URL of this app, e.g. https://sarkari-saathi.vercel.app
//   TOOLS_SECRET         any long random string; the same value must be set on the server
// Optional: ELEVENLABS_VOICE_ID, ELEVENLABS_AGENT_ID (if set, the agent is updated, not created)
//
// The script never prints the API key. It writes ELEVENLABS_AGENT_ID back into .env.local.

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, ".env.local");
const API = "https://api.elevenlabs.io";

function loadEnv() {
  const env = {};
  if (!fs.existsSync(ENV_PATH)) return env;
  for (const line of fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}
function setEnv(name, value) {
  let text = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  const re = new RegExp(`^${name}=.*$`, "m");
  text = re.test(text) ? text.replace(re, `${name}=${value}`) : `${text.replace(/\n?$/, "\n")}${name}=${value}\n`;
  fs.writeFileSync(ENV_PATH, text);
}

const env = { ...loadEnv(), ...process.env };
const KEY = env.ELEVENLABS_API_KEY;
const BASE = (env.TOOLS_BASE_URL || "").replace(/\/$/, "");
const SECRET = env.TOOLS_SECRET || "";
if (!KEY) { console.error("ELEVENLABS_API_KEY missing in .env.local. Run: npx -y @elevenlabs/cli@latest onboard init"); process.exit(1); }
const WITH_TOOLS = /^https:\/\//.test(BASE);
if (!WITH_TOOLS) console.warn("TOOLS_BASE_URL is not set to a public https URL yet, so the agent is created WITHOUT tools (it can talk, but can't look up facts).\nAfter deploying, set TOOLS_BASE_URL in .env.local and run this again to attach the tools.\n");
if (WITH_TOOLS && !SECRET) console.warn("Warning: TOOLS_SECRET is empty, so the tool endpoints are open to anyone.");

const specs = JSON.parse(fs.readFileSync(path.join(ROOT, "lib/tool-specs.json"), "utf8")).tools;
const prompt = JSON.parse(fs.readFileSync(path.join(ROOT, "lib/agent-prompt.json"), "utf8"));

async function call(method, url, body) {
  const res = await fetch(API + url, {
    method,
    headers: { "Content-Type": "application/json", "xi-api-key": KEY },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status}: ${text.slice(0, 600)}`);
  return text ? JSON.parse(text) : {};
}

function toolConfig(t) {
  const properties = {};
  for (const [k, v] of Object.entries(t.parameters)) {
    properties[k] = { type: v.type, description: v.description, ...(v.enum ? { enum: v.enum } : {}) };
  }
  return {
    type: "webhook",
    name: t.name,
    description: t.description,
    response_timeout_secs: 15,
    api_schema: {
      url: `${BASE}/api/tools/${t.name}`,
      method: "POST",
      ...(SECRET ? { request_headers: { "x-tool-secret": SECRET } } : {}),
      request_body_schema: { type: "object", description: t.description, properties, required: t.required },
    },
  };
}

async function upsertTools() {
  let existing = [];
  try {
    const list = await call("GET", "/v1/convai/tools");
    existing = list.tools || [];
  } catch { /* listing is optional */ }
  const ids = [];
  for (const t of specs) {
    const cfg = toolConfig(t);
    const found = existing.find((x) => (x.tool_config?.name || x.name) === t.name);
    if (found?.id) {
      await call("PATCH", `/v1/convai/tools/${found.id}`, { tool_config: cfg });
      ids.push(found.id);
      console.log(`  updated tool ${t.name}`);
    } else {
      const r = await call("POST", "/v1/convai/tools", { tool_config: cfg });
      ids.push(r.id || r.tool_id);
      console.log(`  created tool ${t.name}`);
    }
  }
  return ids;
}

async function main() {
  let toolIds = [];
  if (WITH_TOOLS) { console.log("Tools:"); toolIds = await upsertTools(); }
  const conversation_config = {
    agent: {
      first_message: prompt.first_message_hi,
      language: "hi",
      prompt: { prompt: prompt.system + prompt.phone_addendum + (WITH_TOOLS ? "" : prompt.no_tools_addendum), llm: env.ELEVENLABS_LLM || "gemini-2.5-flash", tool_ids: toolIds, temperature: 0.3 },
    },
    conversation: { max_duration_seconds: Number(env.VOICE_MAX_SECONDS || 480) },
    tts: { model_id: env.ELEVENLABS_TTS_MODEL || "eleven_flash_v2_5", ...(env.ELEVENLABS_VOICE_ID ? { voice_id: env.ELEVENLABS_VOICE_ID } : {}) },
  };
  let agentId = env.ELEVENLABS_AGENT_ID;
  if (agentId) {
    await call("PATCH", `/v1/convai/agents/${agentId}`, { name: "Sarkari Saathi", conversation_config });
    console.log("Agent updated.");
  } else {
    const r = await call("POST", "/v1/convai/agents/create", { name: "Sarkari Saathi", conversation_config });
    agentId = r.agent_id;
    setEnv("ELEVENLABS_AGENT_ID", agentId);
    console.log("Agent created. ELEVENLABS_AGENT_ID written to .env.local.");
  }
  console.log(`\nAgent page:   https://elevenlabs.io/app/agents/agents/${agentId}`);
  console.log(`Talk to it:   https://elevenlabs.io/app/talk-to?agent_id=${agentId}`);
}

main().catch((e) => { console.error("\nFailed:", e.message); process.exit(1); });
