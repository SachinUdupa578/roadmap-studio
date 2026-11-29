# Project validation

From the repository root, run:

```bash
node tests/validate-project.mjs
node tests/behavior-smoke.mjs
node --check app.js
node --check sw.js
node --check functions/index.js
```

The validation script checks curriculum JSON, stable task IDs, study durations, the expanded 224-link GFG resource library, target coverage, AI shortcuts, reset/date controls, FID-based Firebase Messaging, GitHub Pages deployment files and owner-scoped Firestore rules. The behavior smoke test checks language selection, legacy Python-default migration, task reassignment, date-wise completion, shared hackathon progress and the blocked-popup new-tab fallback.

For an interactive manual test, follow `docs/USING_AND_TESTING.md` after starting the local HTTP server.
