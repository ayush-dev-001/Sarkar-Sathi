# Sarkari Saathi — Agent instructions

Read `docs/design.md` and `docs/task.md` before any work. Work only on the current phase in `docs/task.md`; tick its checkboxes when done.

## Hard rules
1. Facts (fees, steps, documents, eligibility) come ONLY from `/data/*.json` via tools. Never hardcode or invent them in prompts, UI or code.
2. Eligibility = deterministic TypeScript over JSON rules. The LLM never decides eligibility.
3. Never ask users for Aadhaar number, bank details or document uploads. No auth, no DB: state in localStorage.
4. Stack is fixed: Next.js App Router + TypeScript + Tailwind, `@google/genai`, Vercel. Don't add libraries without a one-line reason in the PR/commit.
5. UI text in Hindi + English. Large text, mobile-first, simple words.
6. Keep it demo-safe: every API route handles errors and returns a friendly Hindi/English message.
7. Small commits, one feature each. Run `npm run build` and `npm run lint` before saying a task is done.

## Layout
- `app/` pages + `app/api/*` routes
- `lib/tools/` one file per tool + tests
- `lib/gemini/` client, system prompt, tool declarations
- `data/` curated knowledge base (do not edit facts without a source)
