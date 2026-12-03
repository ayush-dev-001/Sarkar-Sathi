# Sarkari Saathi

**Dalal nahi. Saathi.** A voice-first AI guide that tells people which government services they qualify for, what the **official fee** is, which **documents** to carry and **where to go**, in Hindi, English or Telugu, on the website or on a normal phone call.

Live: https://sarkarsathi-phi.vercel.app

## The problem

Fees for services like Passport, Ayushman Bharat and PM-Kisan are fixed and public. People still pay middlemen (dalals) several times more because nobody tells them the rules, the real fee, or the right counter, in a language and format they can use. Many of them can't use a website at all.

## What it does

- **Talk or type** in Hindi, English or Telugu. Mixed Hinglish works too.
- **Eligibility check** for Passport, Ayushman Bharat (with Punjab's Mukh Mantri Sehat Bima Yojana) and PM-Kisan, including the PM-Kisan exclusion rules.
- **Official fee + warning.** Every fee comes with: "if anyone asks for more, it is not official".
- **Checklist card**: fee, documents to carry (tick them off), where to go, what you should never pay for, helpline. **Print** it or **share on WhatsApp**.
- **Nearest centres**: Passport Seva Kendras and a nearby CSC for help with the form, with a note that a CSC's service charge is not a government fee.
- **Document check (Gemini Vision)**: take a photo of a document. Saathi says what it is and whether it works as address proof or date-of-birth proof. The photo is not stored, and no numbers or names are read.
- **Phone call**: "Call me" rings the user from an Indian number. The same agent talks on the call, so people without a smartphone or internet can use it.

## How Gemini is used

| Where | What Gemini does |
|---|---|
| Web chat and phone agent | **Gemini 3.5 Flash** runs the conversation in Hindi/English/Telugu (web: `app/api/chat`, phone: ElevenLabs agent with Gemini as the LLM) |
| Facts | **Function calling** over 5 tools: `check_eligibility`, `find_schemes`, `get_service_info`, `find_nearest_centre`, `build_checklist`. Fees and rules come from the tools, never from the model's memory |
| Cards | Tool results become structured **checklist / centre cards** in the chat |
| Document check | **Gemini Vision** with a JSON response schema. It only classifies the document type from a fixed list; what the document is valid for comes from verified rules in `lib/doccheck.ts` |

**Design rule: Gemini does the talking, verified data does the facts.** Every fact in `data/knowledge_base.json` carries a status (`official`, `news_confirmed`, `user_research`, `third_party`), and the agent asks users to confirm non-official facts on the official site.

## Architecture

```
Browser (Next.js)                         Phone (any mobile)
  │ text ──► /api/chat ──► Gemini ◄──┐       │
  │ photo ─► /api/doc-check ─► Gemini Vision │
  │ voice ─► ElevenLabs agent ───────┤    Exotel (+91) ─► ElevenLabs agent
  │ "Call me" ─► /api/call/start ────┘                      │
  │                                                         ▼
  └──────────── tools (lib/tools.ts) ◄── /api/tools/[tool] (webhook, shared secret)
                      │
              data/knowledge_base.json, data/csc.json
```

## Tech stack

- Next.js 15 (App Router), React 19, TypeScript, plain CSS
- Google Gemini API (`generateContent`, function calling, vision, JSON schema), with a model fallback list in `lib/gemini.ts`
- ElevenLabs Agents for voice (web SDK `@elevenlabs/react`) and phone calls
- Exotel for the Indian phone number
- Deployed on Vercel

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev                  # http://localhost:3000
npm test                     # tool logic tests
```

| Page | URL |
|---|---|
| Landing | `/` |
| Demo login (no OTP) | `/login` |
| Saathi (voice + text) | `/saathi` |

### Environment variables (`.env.local`, never committed)

| Name | Needed for |
|---|---|
| `GEMINI_API_KEY` | text chat and document check |
| `GEMINI_MODEL` | optional model override |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` | website voice and phone agent |
| `ELEVENLABS_PHONE_NUMBER_ID`, `TELEPHONY_PROVIDER` | outbound calls (`exotel` or `twilio`) |
| `TOOLS_BASE_URL`, `TOOLS_SECRET` | agent webhook tools |
| `ALLOWED_CALL_NUMBERS` | numbers allowed to receive calls (see below) |
| `MAX_CALLS_PER_DAY` | daily call limit (default 40) |

`npm run agent` creates or updates the ElevenLabs agent and its tools from `lib/agent-prompt.json` and `lib/tool-specs.json`.

## Demo notes for judges

- **Phone calls only reach our 3 registered team numbers.** The telephony account is on a trial, which only allows verified numbers. If you enter your own number, the site tells you so. The **mic button on the Saathi page gives the same voice experience** to everyone.
- Login is a demo: no OTP or password. Data stays in your browser.
- Scheme data covers Passport (Punjab centres), Ayushman Bharat and PM-Kisan. Some centre and CSC details are marked "call to confirm" because they are not yet verified.

## Project structure

```
app/            pages and API routes (chat, doc-check, call, agent session, tools)
components/     landing, login, saathi (chat, orb, cards), i18n (hi/en/te)
lib/            tools.ts (deterministic logic), gemini.ts, doccheck.ts, agent prompt, tool specs
data/           knowledge base, CSC list
scripts/        create-agent.mjs, voiceover.mjs (demo video voiceover)
docs/           task list and design notes
```

## Roadmap

- Alerts for new schemes by SMS or call
- More states and schemes, with every fact verified against official notifications
- Inbound calling on a toll-free number
