# AI log

This project was built with v0 in a single chat. The chat history holds the full record of prompts, tool calls, and fixes.

## What the AI generated

- The domain logic in `backend/` (intent detection, safety rules, domain agents, orchestrator) and the Next.js UI in `frontend/`.
- The eval runner in `tests/eval.test.ts` and the docs (`README.md`, `EVALUATION.md`, `DATA_QUALITY.md`).
- The Docker, compose, and CI files in `docker/`, `docker-compose.yml`, and `.github/workflows/`.
- The Gemini fallback integration in `backend/services/gemini.ts` and the `/api/ask` route, including server-only API-key handling and data-grounding guardrails.

## Needs human review

- Sign-in is a demo picker with no password or identity provider. Replace it before any real use.
- The Hindi, Marathi, Telugu, and Tamil text has not been reviewed by a native speaker.
- The 7 eval misses in `EVALUATION.md` are reported as-is. The rules were not tuned to pass them.
- The data is synthetic. Prices, MSP values, and subsidy rates are not official figures.
