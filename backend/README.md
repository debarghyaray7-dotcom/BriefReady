# BriefReady backend

Express API that turns one pasted project request into a draft brief. It separates what the request
**confirms** from what is **unclear** or **missing**, quotes the client's own words, and never presents an
assumption as a fact.

## Run

```bash
npm install
npm start          # http://localhost:3001  (PORT env var overrides)
npm test           # 31 tests, Node's built-in test runner, no extra dependencies
```

Environment variables: `PORT` (default 3001), `CORS_ORIGIN` (comma-separated allowed origins, default `*`).

## API

### `POST /analyze`
Body: `{ "text": "<the pasted request>" }` (1 to 5000 characters).

Response (abridged):

```jsonc
{
  "original": "Build a modern website quickly",
  "clauses": [{ "index": 0, "start": 0, "end": 30, "text": "..." }],
  "findings": [
    { "id": "f1", "label": "unclear",   "category": "vague", "quote": "modern", "start": 8, "end": 14,
      "note": "...", "choices": ["Light and minimal", "..."], "clauseIndex": 0 },
    { "id": "f2", "label": "confirmed", "category": "deliverable", "quote": "website", "start": 15, "end": 22 },
    { "id": "f4", "label": "missing",   "category": "scope", "quote": null, "title": "Pages or screens" }
  ],
  "brief": {
    "fields": [{ "key": "deadline", "label": "Deadline", "status": "to_confirm", "value": null, "open": ["quickly"] }],
    "checklist": [{ "status": "confirmed", "text": "Deliver: website" }, { "status": "to_confirm", "text": "Confirm deadline (unclear: \"quickly\")" }],
    "openPoints": ["modern", "quickly"],
    "markdown": "# Project brief (draft) ..."
  },
  "questions": [{ "id": "q1", "key": "scope", "priority": "High", "text": "...", "reason": "...", "choices": null }],
  "questionsTotal": 8,
  "clientMessage": "Hi, thanks for the details. ...",
  "meta": { "counts": { "confirmed": 1, "unclear": 2, "missing": 8 }, "droppedUnverified": 0, "engine": "rule-based" }
}
```

Errors are JSON `{ "error": "..." }` with status 400 (bad input), 413 (body too large), 429 (rate limit), 500.

### `GET /samples`  sample requests for demos
### `GET /health`   liveness check

## How the engine works (`src/engine`)

1. `splitter.js` cuts the text into clauses and keeps character offsets.
2. `detectors.js` runs rule-based detectors (regex and word lists) for deliverables, pages, features, dates,
   budget, responsibilities, constraints, purpose, design anchors, revisions, completion criteria, and vague words
   (`lexicon.js`). Every detector returns the exact phrase and its position.
3. `analyze.js` adds **Missing** items only for decisions nothing in the request addresses, then runs
   `verifyFindings`: any Confirmed or Unclear item whose quote is not a literal slice of the request is dropped.
4. `questions.js` merges Unclear and Missing items by topic, ranks them High / Medium / Low, and caps the list at 8.
5. `brief.js` builds the brief, checklist and Markdown from **Confirmed items only**. Other fields say `To be confirmed`.

## Responsible design

- Request text is processed in memory. It is never logged or stored.
- Input limit 5000 characters, body limit 20 KB, 30 requests per minute per IP.
- All output is JSON; the frontend must render quotes as plain text, never as HTML.
- No external services or AI models are called. All logic is deterministic and testable.

## Known limitations

- Rule-based detection works best on English; a few Hinglish words are supported. Unusual phrasing can be missed,
  which shows up as a Missing item rather than a wrong Confirmed one.
- It cannot judge whether a request is realistic or fairly priced.

## Deploy (Render)
New Web Service, build command `npm install`, start command `npm start`. Set `CORS_ORIGIN` to the frontend URL.
