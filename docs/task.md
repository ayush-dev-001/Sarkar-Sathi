# Sarkari Saathi — Tasks & Phases

Rule: finish a phase's **Done when** before starting the next. If a phase overruns its timebox, cut scope, don't borrow from later phases.

## Cut lines
- **24-hour hackathon:** Phase 1 → 2 → 3 → 4 (landing + chat only) → 6. Skip 5 and 5b.
- **36-hour hackathon:** all core phases + 5, then 5b only if 3 hours are left before Phase 6.
- **Sleep:** 3–4 hours after Phase 3. A tired solo builder ships bugs.

---

## Phase 0 — Data & accounts (parallel, ongoing)
- [ ] Passport JSON (passportindia.gov.in), every fact with `source` + `verifiedOn`
- [ ] PM-Kisan JSON (pmkisan.gov.in) — exclusion rules with operators
- [ ] Ayushman JSON (pmjay.gov.in) — `defaultResult: "maybe"` + `maybeHowToCheck`
- [ ] `data/csc.json`: 10–15 CSCs + nearest PSK/POPSK around Phagwara/Jalandhar
- [ ] `commonProblems`: talk to 1 CSC operator / applicant
- [ ] Gemini API key (+ backup)
- [ ] Twilio account + phone number; note account SID/token
- [ ] Upstash Redis free database
- [ ] Vercel account linked to GitHub
- [ ] Test browser Hindi voice on the demo laptop (Chrome)

## Phase UI — Frontend shells (done first, by request)
- [x] Landing page (scroll story) — `app/page.tsx` + `components/landing/`
- [x] Demo login — `app/login` + `components/login/`
- [x] Saathi voice/text screen — `app/saathi` + `components/saathi/`
- [ ] Run locally: `npm install` then `npm run dev`, check all three pages

## Phase 1 — Brain + text chat (hours 0–4)
- [ ] `/api/chat` calling Gemini with the system prompt (design.md §6)
- [ ] Saathi page text mode wired to `/api/chat`
- [ ] Deploy to Vercel once

**Done when:** deployed URL; chat replies in Hindi and English.

## Phase 2 — Tools + grounded answers (hours 4–10) ← core
- [ ] Rules engine + `check_eligibility` with tests (3–4 cases per service)
- [ ] `get_service_info`, `find_schemes`, `find_nearest_csc`, `build_checklist`
- [ ] Function calling in `/api/chat`
- [ ] Chat renders cards: eligibility, steps, **official fee + warning**, CSC, checklist
- [ ] Guardrail test: ask the passport fee 5 ways → always the JSON fee

**Done when:** full passport flow in text, end to end, correct facts.

## Phase 3 — Phone call (hours 10–16) ← core, hard timebox
- [ ] First hour: make Twilio call your own phone with a hard-coded Hindi `<Say>`. If this fails, fix account/number before anything else
- [ ] `/api/call/start` (website button → outbound call)
- [ ] `/api/call/voice` + `/api/call/turn` loop with `<Gather input="speech" language="hi-IN">`
- [ ] Conversation memory in Redis by `CallSid`
- [ ] Call-mode prompt: max 2 sentences per turn, confirm what was heard
- [ ] "Mujhe call karo" button on Saathi page

**Done when:** pressing the button rings your phone and the passport flow completes by voice.
**Fallback if blocked by hour 15:** browser voice mode on the Saathi page as the voice demo.

## Phase 4 — Polish (hours 16–20)
- [ ] Scheme finder from login profile
- [ ] Checklist card print/share
- [ ] Mobile layout check of all pages
- [ ] Test with one non-tech person

## Phase 5 — Stretch: SMS + missed call (36h only)
- [ ] SMS checklist after the call (if SMS provider/DLT allows)
- [ ] Missed-call → callback

## Phase 5b — Stretch: new-scheme alerts (only after everything above is stable)
- [ ] Tiny store for demo users (phone, email, profile)
- [ ] Scraper script: fetch list, diff, save new ones as `status: "unverified"`
- [ ] "Check for new schemes" admin button (manual trigger)
- [ ] Admin verify screen: fill rules + source, click "Verify"
- [ ] Unverified → "may be relevant" alert; verified → real eligibility → "aap eligible ho"
- [ ] Email alert first; SMS/call if ready

## Phase 6 — Demo prep (last 4–5 hours, never skipped)
- [ ] Feature freeze
- [ ] Rehearse demo script 3 times (design.md §9), including the live call
- [ ] Record backup demo video
- [ ] 5–6 slides: problem, solution, demo, how Gemini is used, vs myScheme, future scope
- [ ] README with setup + screenshots
