# JanSahayak Voice — Multilingual Rural Welfare Voice Mediator

**One phone call. Every scheme you’re owed.**

JanSahayak Voice is a voice-first welfare connector and mediator for rural Indian citizens. In a single hands-free phone call (supporting 11 Indian languages), it collects 8 core facts once with read-back verification, filters **85 active Central & Telangana schemes** (plus 1–2 fact near-miss checks such as PMFBY crop insurance), consolidates a single **Have It vs. Missing** papers list, and hands off a structured **Decided Work** case file to the nearest verified local village agent (CSC VLE, Postman, or Bank Mitra).

It **never** asks for, accepts, or stores Aadhaar numbers, OTPs, or bank account/IFSC details, and **never** files government forms or solves captchas on the phone.

---

## Verified Metrics & Capabilities

- **85 active schemes** — 100% reachable across 15 Central categories + Telangana state schemes; closed schemes like `PMGDISHA` (closed March 2024) are permanently excluded and blocked.
- **2,304 citizen profiles swept** — Full Cartesian combinatorial test suite passes with **0 crashes, 0 duplicates, and 0 mutual-exclusion violations** (`0–40` matches, `12.64` avg; spoken shortlist capped to top 8–15 highest-impact schemes while attaching the full matched list to the agent handoff file).
- **41/41 automated QA & guardrail tests passing** — Covering `SUB-02`, `FUNC-01..08`, `VOX-02..06`, `SEC-01..04`, `DAT-01..04`, combinatorial invariants, slang-tolerant multi-slot NLU, mid-call open Q&A, live Dialect Memory learning, PII-free `.jsonl` export, and live QA regression fixes.
- **Two voice modes + zero-key resilience**:
  - **Default Guided 7-Stage Call** — Works 100% out of the box with zero API keys using browser Web Speech API, deterministic multilingual FSM, live online **Dialect Memory** learning + PII-free `.jsonl` training export, and grounded 85-scheme mid-call Q&A.
  - **Optional Gemini Upgrades** — Automatically activates **Live AI Voice** (real-time full-duplex barge-in + tool calling), **HD Audio Transcription** (noisy rural audio & dialect hints), **Google Search Grounding** (live verified citations), and **HD Indian Studio Streaming TTS** when `GEMINI_API_KEY` is configured — with automatic zero-key fallback if unset or rate-limited.

---

## Clean-Room Quick Start (Zero API Keys Required)

### Option 1: Docker Compose (`SUB-01`)
Runs out of the box in a brand-new clone with **no `.env` file**:

```bash
docker compose up --build
```

Open `http://localhost:3000` in an Incognito browser.

### Option 2: Local Node.js (Node 20+)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Optional Environment Variables (`.env.example`)

All core voice flows, deterministic 7-stage FSM, multilingual NLU, Dialect Memory, PII redaction, 85-scheme matching, and Local Agent handoff work **100% offline with zero keys**. All Gemini API calls run strictly server-side in `server.ts`, and every model ID is overridable in `.env`:

- `GEMINI_API_KEY` *(optional)* — Enables optional Gemini voice, transcription, NLU, and search grounding enhancements.
- `GEMINI_NLU_MODEL` *(optional, default `gemini-3.1-flash-lite`)* — Fast streaming dialect/multi-slot NLU model.
- `GEMINI_SEARCH_MODEL` *(optional, default `gemini-4-hydrogen`)* — Google Search grounded welfare Q&A model.
- `GEMINI_TTS_MODEL` *(optional, default `gemini-3.8-flash-lite-tts`)* — Low-latency Indian studio streaming TTS model.
- `GEMINI_TRANSCRIBE_MODEL` *(optional, default `gemini-3.5-transcribe`)* — Dedicated HD audio clip transcription model.
- `GEMINI_LIVE_MODEL` *(optional, default `gemini-3.8-live`)* — Real-time bidirectional Live AI Voice model.
- `APP_URL` *(optional)* — Public base URL when deployed.

---

## Automated Hackathon QA Suite (`npm run test:qa`)

Run all **41/41** automated verification tests locally:

```bash
npm run test:qa
```

See [`QA_TEST_SHEET.md`](./QA_TEST_SHEET.md) for the 1-page printable manual & demo pre-flight checklist.
