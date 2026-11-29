# Roadmap Studio — Personal Learning Tracker

A local-first, configurable daily learning tracker for Python/DSA, competitive programming, backend development, AI/ML integration, frontend fundamentals, open-source preparation and selected hackathons.

The plan is generated from the user's choices. It does **not** force every user into a 12-month schedule: selecting fewer modules produces a shorter plan, and entering more study hours per day shortens the calendar duration.

## Highlights

- Choose a start date; the app generates Day 1, Day 2, Day 3… and calculates calendar dates automatically.
- Optional Python + DSA foundation module, sourced from the included GeeksforGeeks topic library. Codeforces preparation always uses Python; this full foundation module can be skipped independently.
- Codeforces and all algorithm-practice tasks use Python only. The full Python + DSA foundation is a separate optional module: users who already know the fundamentals can skip it while keeping Python-based contest practice. The resource library follows selected modules and only shows the full GFG Python catalogue when that foundation is selected.
- Choose individual targets: Amazon HackOn, AWS AI/ML Hackathon, Walmart Sparkathon, Flipkart GRiD, Google Solution Challenge, SIH, PES Hashcode, Microsoft Imagine Cup, GSoC and Codeforces 2000. Optional campus targets include ACM RVCE and the Coding Club / Frequency Club 8th Mile events.
- Select backend, AI/ML and optional frontend preparation independently.
- Set available study hours per day. There are no automatically inserted rest days.
- Track planned tasks, completed tasks, completion dates, unfinished work and extra work completed beyond the plan.
- Reassign an unfinished task to another plan day without deleting or duplicating it. It disappears from the original day, appears on the chosen day, and the roadmap jumps to the destination so the move is visible.
- Change the start date for testing while preserving day numbers and task progress.
- Reset progress separately from resetting the roadmap.
- Local-first use with JSON backup/restore. Firebase Authentication + Firestore sync is optional.
- Optional browser notifications, Firebase push reminders and verified-email reminders.
- ChatGPT and Claude shortcuts live beside the resource catalogue in a two-column Tools panel. GFG/learning resource links open in a separate browser window when allowed, with a direct new-tab fallback.

## Run locally

This is a static HTML/CSS/JavaScript project. No frontend build step or npm install is required.

1. Install Python 3 if it is not already installed.
2. Open a terminal in the repository folder.
3. Start a local web server:

   ```bash
   python -m http.server 4173
   ```

4. Open <http://localhost:4173> in your browser.
5. Create a roadmap in the setup wizard. Codeforces preparation is Python-only; choose whether to include the full optional Python + DSA foundation. Firebase is not required for local testing.
6. Test task reassignment from either the Roadmap or Daily log tab. The assigned task must leave its old date and appear once on the destination date.
7. Optional checks: `node tests/validate-project.mjs`, `node tests/behavior-smoke.mjs`, `node --check app.js` and `node --check functions/index.js`.

Do not open `index.html` directly with `file://`; browser modules, service workers and notifications require a local HTTP server or HTTPS hosting.

## Firebase connection (optional)

Each person should create and connect **their own Firebase project**. The repository does not contain a shared Firebase project, credentials, service-account file or another user's data.

Follow [Firebase setup for users](docs/FIREBASE_SETUP.md). The tracker uses Firebase Authentication and Cloud Firestore. Publish the included `firestore.rules` to restrict each user's data to their own Firebase Auth UID.

The Firebase web config is a client identifier, not a secret. Security comes from Authentication, Firestore Rules and (optionally) App Check. Never put a Firebase Admin service-account JSON file or email-provider API key in the frontend.

## Notifications and email

- Browser notifications can remind you while the tracker is open on that browser/device.
- Background push notifications require Firebase Cloud Messaging, a VAPID public key, the service worker and deployment of the scheduled Cloud Function. The client registers a Firebase Installation ID (FID) and the backend sends to that FID using the current Firebase Messaging API.
- Daily email reminders are optional and require a verified Firebase Auth email, a Resend account/domain, a server-side secret and deployment of the email Cloud Function.
- Scheduled Cloud Functions/Cloud Scheduler may require the Firebase/Google Cloud Blaze billing plan. Review current pricing before enabling them.

See [notifications and optional email](docs/NOTIFICATIONS_EMAIL.md).

## Date-wise completion model

Each scheduled item has a stable task ID. Completion records are separate from the generated calendar date. The daily log distinguishes:

- tasks scheduled for that plan day;
- tasks completed from that day's schedule;
- any scheduled task actually completed on the selected calendar date (including moved/backlog work);
- extra completed work not present in the schedule; and
- notes for that calendar date.

Use **Settings → Dates & testing → Update start date** to rebase calendar dates without deleting task progress. Use **Reset progress** to clear completion/log data while keeping the current plan. Download a JSON backup before destructive tests.

## Deploy to GitHub Pages

1. Create a new public GitHub repository and upload the project files.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**. The repository already includes `.github/workflows/pages.yml`; it packages only the static site files into `_site` and deploys them.
4. Push your files to the `main` branch, then open the repository's **Actions** tab to follow the deployment.
5. In your own Firebase Authentication settings, add the published GitHub Pages hostname to Authorized domains before signing in from the deployed site.

All app asset paths are relative so the app can run from a GitHub Pages repository subpath.

## Repository structure

```text
index.html
styles.css
app.js
data/curriculum.json
assets/icon.svg
sw.js
manifest.webmanifest
firestore.rules
firebase.json
functions/
  index.js
  package.json
tests/
  validate-project.mjs
  behavior-smoke.mjs
docs/
  FIREBASE_SETUP.md
  NOTIFICATIONS_EMAIL.md
  USING_AND_TESTING.md
```

## Resource notes

The resource library includes 224 unique GeeksforGeeks links: the source-syllabus links plus expanded, topic-specific coverage for linked lists (17 references), trees (25), graphs (21), and dynamic programming (25). The additions cover linked-list search/middle/deletion/reversal/merge patterns; tree diameter, LCA, views, traversal and construction; graph cycles, connectivity, DSU, bipartite checks, SCCs and articulation points; and DP grids, coin change, edit distance, knapsack, stock, path and interval-style patterns. The source syllabus links are preserved. Not every external URL is guaranteed to remain live forever; report broken links through Issues. The linked-list, tree, graph and dynamic-programming groups use clean topic names; no source-document status notes are displayed. Python contest setup references are included separately from the optional full GFG Python foundation library.

## Privacy

- Without Firebase, progress is stored in the current browser's local storage.
- With Firebase, progress is stored under the signed-in user's UID in their own Firebase project.
- No user needs to connect Gmail or grant mailbox access.
- Email reminders are opt-in and can be disabled in Settings.
- Do not commit Firebase service-account files, API provider secrets or personal JSON backups.

## License

MIT — see [LICENSE](LICENSE).
