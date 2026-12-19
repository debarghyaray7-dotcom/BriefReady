# BriefReady
Turn a vague client request into a clear, editable brief. Nothing guessed. Everything quoted.

Live app: https://briefready-b191c.web.app  (click "Continue as Guest": no account needed)
API: https://briefready-h1ng.onrender.com  (free tier; the first request after idle can take up to a minute)

## What it does
Paste a client request. BriefReady splits it into clauses, labels every point Confirmed, Unclear or Missing, and quotes the client's exact words for each. The draft brief is built from Confirmed points only; everything else says "To be confirmed". You edit the brief, resolve vague words with choices, and copy a prioritised message of questions to send the client.

## Run it locally
Backend (Node 18+):
    cd backend && npm install && npm test && npm start     # http://localhost:3001
App (Flutter):
    cd app && flutter pub get
    flutter run -d chrome --dart-define=API_URL=http://localhost:3001
Guest mode needs no Firebase setup. Google/email login uses the Firebase project in lib/firebase_options.dart.

## Architecture
- app/: Flutter (web + iOS), Provider state, shared_preferences for autosave and history, Firebase Auth (optional).
- backend/: Node + Express. GET /health, GET /samples, POST /analyze. 5,000 character limit, 30 requests/min/IP, request text is never logged or stored.
- Engine (backend/src/engine): rule-based splitter, detectors and vague-term lexicon. Every Confirmed or Unclear finding must be a literal slice of the request (verified in code), otherwise it is dropped.
- Tests: 45 tests over 26 sample requests (npm test), including "no Confirmed item without a literal quote".

## Known limitations
- Rule-based and English-first; unusual phrasing shows up as Missing rather than a wrong Confirmed.
- The free Render server sleeps when idle.
- History is stored on the device, not synced.
- [Add anything still failing after your final test, for example PDF download on the web.]

## AI disclosure
We used Claude (Anthropic) to help write and debug code and draft documentation. Idea, design decisions, testing and deployment are the team's.

## Team ZettaByte
Debarghya Ray (frontend, deployment), Anirup Roy (extraction engine, API), Prajeet Chatterjee (research, QA, docs).
