---
description: Add a new agent tool (function calling)
---
1. Create `lib/tools/<name>.ts` that reads only from `/data`.
2. Add a test with at least 3 cases in `lib/tools/<name>.test.ts`.
3. Add its declaration in `lib/gemini/tools.ts` (name, description, parameters).
4. Register it in the `/api/chat` tool dispatcher.
5. Render its result as a card in the chat UI if user-facing.
