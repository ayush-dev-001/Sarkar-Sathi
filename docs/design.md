# Sarkari Saathi — Design

> Voice-first AI guide that tells people which government schemes they qualify for and walks them through applying, step by step, in Hindi or English — on a phone call or on the website.

## 1. Problem (one line)
People pay middlemen because they don't know the steps, the official fee, or the documents. We remove the information gap so the middleman isn't needed.

## 2. Constraints (these drive every decision)
- Solo builder, 24–36 hour hackathon (now running).
- Languages: Hindi + English (Hinglish understood).
- Services: **Passport** (hero demo), **Ayushman Bharat card**, **PM-Kisan**.
- Budget: small paid spend OK (phone number + call minutes), AI on Gemini free tier.

## 3. Scope

### Core (must work on demo day)
1. **One AI brain** (`/api/chat`) used by every channel.
2. **Phone call**: "Mujhe call karo" button on the website → the agent calls the user's phone and runs the full flow in Hindi/English.
3. **Website chat** (text, plus browser voice where it works): same brain.
4. Eligibility check, steps, official fee + warning line, documents, nearest CSC/PSK.
5. Scheme finder from a short profile.
6. Checklist card (website).

### Stretch (only after core is stable)
7. SMS checklist after the call (depends on SMS/DLT readiness).
8. Missed-call → callback flow.
9. New-scheme alerts: scraper finds new schemes (unverified) → research team verifies and fills rules with sources → verified schemes run real eligibility → alert by email, then SMS, then call. Unverified schemes only get a "may be relevant" alert.

### Out (future-scope slide only)
Real login/OTP, document upload, automatic (cron) scraping, more languages, more services, all-India CSC data.
The login page in the UI is a **demo login** (name + phone saved in the browser), not real auth.

## 4. Architecture

```
Website (Next.js)                         Phone (Twilio)
  landing → login → /saathi chat            user's phone rings
        │                                        │
        ▼                                        ▼
  /api/chat  ◄──────────── same brain ───────  /api/call/voice  (TwiML webhooks)
        │                                       /api/call/turn
        ▼
  lib/agent  → Gemini (function calling)
        │
        ▼
  tools (plain TypeScript, deterministic)
    get_service_info · check_eligibility · find_schemes
    find_nearest_csc · build_checklist
        │
        ▼
  /data/*.json (curated, human-verified)

  Call memory (per CallSid): Upstash Redis (free tier)
```

**Key rule:** the LLM never decides facts. Fees, steps, documents and eligibility come only from tools reading `/data`. The LLM's job is conversation.

### Phone call design (turn-based, no audio streaming)
1. Website "Mujhe call karo" → `/api/call/start` asks Twilio to call the number.
2. Twilio answers → `/api/call/voice` returns TwiML: greeting + `<Gather input="speech" language="hi-IN">`.
3. User speaks → Twilio sends the text to `/api/call/turn` → same agent → reply text.
4. Reply goes back as `<Say>` (Hindi voice) + next `<Gather>`. Loop until done.
5. Conversation history stored in Redis by `CallSid` (serverless functions forget between requests).

Why turn-based: works on Vercel with plain webhooks, no WebSocket server, no audio resampling. 1–3 s pause per turn is acceptable for a guide.

## 5. Tech stack

| Layer | Choice | Why |
|---|---|---|
| App | Next.js (App Router, TypeScript) | Comfort stack, one repo, one deploy |
| Pages | Landing / login / chat as hand-built HTML+CSS+JS (served by Next) | Heavy custom animation, no framework overhead |
| AI | Gemini Flash via `@google/genai` | Free tier, good Hindi, function calling |
| Phone | Twilio Programmable Voice (`<Gather>` speech + `<Say>`) | Simplest working phone loop |
| Call memory | Upstash Redis free | Survives between webhook calls |
| Browser voice | Web Speech API (`hi-IN`) + `speechSynthesis` | Free; test Hindi voice on the demo laptop |
| Data | JSON files in repo | 3 services; no DB, no RAG for facts |
| Deploy | Vercel | One click |

## 6. AI agent design

### System prompt rules (summary)
- Reply in the user's language. Short sentences. One question at a time. On calls: max 2 sentences per turn.
- Never state a fee, step, document or eligibility rule that did not come from a tool result.
- If a tool has no answer: "mujhe pakka nahi pata" + official helpline from data.
- Always say the official fee and the warning line when giving a fee.
- Never ask for Aadhaar number, bank details, or documents.

### Tools

| Tool | Input | Output |
|---|---|---|
| `get_service_info` | `serviceId` | steps, documents, fees, mode, links |
| `check_eligibility` | `serviceId`, `answers` | `{result: yes/no/maybe, reasons[], nextQuestion?, howToCheck?}` |
| `find_schemes` | `profile` | eligible / maybe services with one-line benefit |
| `find_nearest_csc` | `pincode` | up to 3 centres |
| `build_checklist` | `serviceId`, `answers` | documents, fee, place, steps |

Eligibility = rules engine over JSON (`field op value`, first match wins). **Ayushman returns `maybe`** with the official way to check, because real eligibility needs the government database.

## 7. Data schema
See `data/services/_template.json`. Every fact carries `source` + `verifiedOn`.

## 8. Screens
1. **Landing** (`/`): scroll story — pixel icons build "Sarkari Saathi", scheme cards fan/scatter/wheel, a phone rings and zooms in, dark manifesto line. CTA → login.
2. **Login** (`/login`): demo login (name, phone, language). Stored in the browser.
3. **Saathi** (`/saathi`): voice-first screen — dot equaliser glow, voice/text toggle, chat card, "Mujhe call karo" button.
4. Checklist card inside chat (print/share).

## 9. Demo script (3 minutes)
1. Problem in one sentence + one real story.
2. Website: "Mujhe passport banwana hai" → questions → steps, official fee + warning, nearest PSK.
3. **Click "Mujhe call karo" → judge's phone rings → same flow in Hindi.**
4. Scheme finder: farmer profile → PM-Kisan yes, Ayushman "maybe — yahan check karo".
5. Why we win vs myScheme: phone call, step-by-step, offline guidance, grounded facts.

## 10. Risks
| Risk | Plan |
|---|---|
| Twilio can't call Indian numbers / trial limits | Test a real call to your own phone in the first hour of Phase 3; upgrade account (paid OK) |
| Hindi speech recognition weak on calls | Short questions, yes/no style; repeat-back confirmations |
| Browser Hindi TTS robotic or missing | Test on demo laptop; text chat is the fallback |
| Wrong fee/step shown | Facts only from verified JSON; verify-facts workflow |
| Free-tier rate limits | Backup API key |
| Venue Wi-Fi fails | Phone hotspot + recorded backup video |
| Scraper breaks / SMS blocked by DLT | Stretch only; manual trigger; email fallback |
