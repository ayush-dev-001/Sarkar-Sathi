# Sarkari Saathi

Voice-first AI guide for government schemes and services (Hindi + English): eligibility, official fee, documents, nearest CSC — on the website or a phone call.

## Run locally (Windows terminal, in this folder)

```bash
npm install
npm run dev
```

Open http://localhost:3000

| Page | URL |
|---|---|
| Landing (scroll story) | `/` |
| Demo login | `/login` |
| Saathi voice/text | `/saathi` |

Copy `.env.example` to `.env.local` and add keys as phases need them.

## Folders
- `app/` — Next.js routes (pages; `app/api/*` comes in Phase 1)
- `components/` — page components, CSS and the animation engines
- `data/` — curated knowledge base (official sources only)
- `docs/` — `design.md` (plan), `task.md` (phases)
- `CLAUDE.md` — build rules
