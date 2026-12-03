# Sarkari Saathi — Tasks & Phases (status: 3 Dec, 19:20)

Legend: [x] done · [ ] pending · [~] replaced by a better approach (no longer needed)

## What changed from the original plan
- Phone calls: ElevenLabs Agents (Gemini 3.5 Flash) + Exotel Indian number (+91 80 4709 3610) instead of Twilio `<Gather>` + Redis.
- Website voice: same ElevenLabs agent in the browser (`@elevenlabs/react`) instead of browser speech APIs.
- Languages: Hindi, English, Telugu.

---

## Phase 0 — Data & accounts
- [x] Knowledge base for Passport, Ayushman (incl. Punjab MMSY, 70+ rule), PM-Kisan with sources + status flags — `data/knowledge_base.json`
- [ ] CSC list verified by phone: at least 10 of 17 rows with phone, timing, services (all are `third_party` now)
- [ ] Field research: 1 CSC operator / 2–3 applicants → "where touts ask money" (`field_research_todo`)
- [x] Gemini API key · [ ] backup key
- [x] ElevenLabs account + agent · [x] Exotel account + number · [x] Vercel deploy
- [~] Twilio number, Upstash Redis, browser Hindi TTS test

## Phase UI — Frontend
- [x] Landing scroll story (cards fan → scatter → pile → wheel, phone zoom, manifesto)
- [x] Demo login (hi / en / te)
- [x] Saathi page: animated orb, transcript, voice (ElevenLabs) + text (Gemini)
- [x] Language switcher on all pages, auto-translate disabled
- [ ] Card illustrations in `public/cards/*.webp` (optional; prompts ready)

## Phase 1 — Brain + text chat
- [x] `/api/chat` with Gemini + function calling, model fallback, clear errors
- [x] Saathi text mode wired to `/api/chat`
- [x] Deployed: https://sarkarsathi-phi.vercel.app
- [ ] Confirm chat replies in Hindi, English and Telugu after the `GEMINI_MODEL` fix

## Phase 2 — Tools + grounded answers
- [x] Rules engine + `check_eligibility` (19 tests passing)
- [x] `get_service_info`, `find_schemes`, `find_nearest_centre`, `build_checklist`
- [x] Same tools used by phone agent (webhooks `/api/tools/*`, secret header) and website chat
- [ ] **Chat shows a checklist card** (fee + warning, documents, where to go) instead of only text
- [ ] Guardrail test: ask the passport fee 5 different ways (hi/en/te) → always the JSON fee + warning

## Phase 3 — Phone call
- [x] Agent calls your phone from the Exotel number (dashboard test call works)
- [x] `/api/call/start` + "Mujhe call karo" button (Exotel/Twilio switch via `TELEPHONY_PROVIDER`)
- [x] Call-mode prompt: short turns, recap at the end, CSC fee rule, helpline instead of website
- [~] `/api/call/voice`, `/api/call/turn`, Redis memory (ElevenLabs handles the call)
- [ ] Website button tested end to end on the deployed site (needs Vercel env + redeploy)
- [ ] Calls to numbers other than yours: Exotel KYC, or add teammates' numbers

## Phase 4 — Polish
- [x] Scheme finder via chat ("Meri schemes dikhao" → `find_schemes`)
- [ ] Checklist card print / share (with the Phase 2 card)
- [x] Mobile layout of all pages
- [ ] Test with one non-tech person (parent / mess staff / security guard) and note what confused them

## Phase 5 — Stretch
- [ ] **Inbound calls:** assign the Voicebot flow to the ExoPhone in Exotel ("Installed App") so anyone can call +91 80 4709 3610 and talk to Saathi
- [ ] SMS checklist after the call (needs DLT; likely skip)

## Phase 5b — New-scheme alerts → future scope slide only

## Phase 6 — Demo prep (never skipped)
- [ ] Feature freeze
- [ ] 3-minute demo script; rehearse 3 times including the live call on speaker
- [ ] Record backup demo video (website + phone call)
- [ ] 5–6 slides: problem, solution, live demo, how Gemini is used, vs myScheme, future scope
- [ ] README with setup + screenshots
- [ ] After the hackathon: rotate the Gemini key (it was pasted in chat)
