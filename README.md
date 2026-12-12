<div align="center">

# Roadmap Studio

### A configurable, local-first learning planner for focused skill-building and hackathon preparation

<p>
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=202124" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=202124" alt="Firebase" />
  <img src="https://img.shields.io/badge/Local--First-6D5CE8?style=for-the-badge&logoColor=white" alt="Local first" />
</p>

<p>
  <a href="https://github.com/SachinUdupa578/roadmap-studio">Repository</a> ·
  <a href="https://github.com/SachinUdupa578/roadmap-studio/tree/main/docs">Guides and documentation</a> ·
  <a href="https://github.com/SachinUdupa578/roadmap-studio/tree/main/tests">Validation tests</a>
</p>

</div>

## The idea

Roadmap Studio turns a set of learning goals into a day-by-day plan that can be adjusted as real life happens. It is designed for people preparing across areas such as Python and DSA, competitive programming, backend development, AI/ML, frontend fundamentals, open-source contributions and selected hackathons.

The roadmap is generated from the modules and targets a person selects. It does **not** force every user into a fixed 12-month schedule: fewer modules create a shorter plan, while more available study time shortens the calendar duration.

## What makes it useful

| Capability | What it does |
|---|---|
| Configurable roadmap | Select modules and targets independently instead of following one rigid curriculum |
| Start-date aware planning | Generates Day 1, Day 2, Day 3… and maps each plan day to a calendar date |
| Adjustable daily effort | Uses the study hours you have available; it does not insert automatic rest days |
| Task tracking | Records planned work, completion, completion dates, unfinished tasks and extra work |
| Task reassignment | Moves unfinished work to another plan day without deleting or duplicating the task |
| Separate resets | Reset progress without discarding the roadmap, or reset the roadmap separately |
| Portable progress | Export and restore a JSON backup |
| Optional cloud sync | Connect your own Firebase Authentication and Cloud Firestore project |
| Optional reminders | Browser notifications, Firebase push reminders and verified-email reminders |

## A flexible planning workflow

```mermaid
flowchart TD
    A([🎯 Choose learning goals]) --> B[Select modules and target events]
    B --> C[Set start date and daily study hours]
    C --> D[Generate personalised roadmap]
    D --> E[Work through daily tasks]
    E --> F{Task completed?}
    F -->|Yes| G[Record completion and notes]
    F -->|Not yet| H[Keep unfinished or reassign]
    H --> E
    G --> I[Review progress and next day]
    I --> E

    classDef choose fill:#EDE9FE,stroke:#7C3AED,color:#3B0764,stroke-width:1.5px;
    classDef plan fill:#DBEAFE,stroke:#2563EB,color:#1E3A8A,stroke-width:1.5px;
    classDef work fill:#D1FAE5,stroke:#059669,color:#064E3B,stroke-width:1.5px;
    classDef decision fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:1.5px;
    class A,B choose;
    class C,D plan;
    class E,G,H,I work;
    class F decision;
```

## Personalise the roadmap

Choose only the preparation tracks that matter to your current goal:

- **Python and DSA:** An optional foundation module built around the included GeeksforGeeks topic library.
- **Competitive programming:** Codeforces preparation uses Python. The full Python + DSA foundation is separate and can be skipped if you already know the fundamentals.
- **Backend development:** Select backend preparation independently.
- **AI/ML:** Add the AI/ML preparation track when it matches your goals.
- **Frontend:** Include frontend fundamentals as an optional track.
- **Hackathons and programmes:** Choose individual targets such as Amazon HackOn, AWS AI/ML Hackathon, Walmart Sparkathon, Flipkart GRiD, Google Solution Challenge, Smart India Hackathon, PES Hashcode, Microsoft Imagine Cup, Google Summer of Code and Codeforces 2000. Optional campus targets include ACM RVCE and Coding Club / Frequency Club 8th Mile events.

The resource catalogue follows the selected modules. The complete GFG Python catalogue appears only when the optional Python + DSA foundation is selected.

## Stay in control when plans change

A roadmap should adapt when a day goes off-plan. Roadmap Studio keeps task identity separate from the calendar day, so unfinished work can be reassigned without losing its history or creating duplicate copies.

The Daily Log distinguishes:

- Tasks scheduled for the plan day.
- Tasks completed from that day's schedule.
- Scheduled work completed on the selected calendar date, including moved or backlog work.
- Extra completed work that was not in the schedule.
- Notes recorded for that calendar date.

Changing the start date rebases calendar dates while preserving day numbers and task progress. Reset progress clears completion and log data while keeping the current plan. Download a JSON backup before destructive tests.

## Run locally

Roadmap Studio is a static HTML, CSS and JavaScript project. There is no frontend build step and no `npm install` is needed to run the application locally.

### Prerequisite

- Python 3 installed on your machine.

### Start the local server

From the repository root:

```bash
python -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173) in your browser and create a roadmap using the setup wizard.

> Do not open `index.html` directly with `file://`. Browser modules, service workers and notifications require a local HTTP server or HTTPS hosting.

### Run the project checks

Node.js is useful for the repository's validation scripts, but it is not required to serve the static application.

```bash
node tests/validate-project.mjs
node tests/behavior-smoke.mjs
node --check app.js
node --check functions/index.js
```

A useful behaviour check is task reassignment from either the Roadmap or Daily Log tab: the task should disappear from its original date and appear exactly once on the destination date.

## Optional Firebase connection

Firebase is optional. Each user should create and connect their **own** Firebase project; the repository does not provide a shared Firebase project, service account or another user's data.

The tracker uses:

- Firebase Authentication for sign-in.
- Cloud Firestore for synchronised progress.
- Firestore security rules to scope each user's records to their Firebase Auth UID.

Follow the [Firebase setup guide](docs/FIREBASE_SETUP.md) and publish the included `firestore.rules` to your own project.

The Firebase web configuration is a client identifier, not a server secret. Security comes from Authentication, Firestore Rules and, optionally, App Check. Never place a Firebase Admin service-account JSON file or an email-provider API key in frontend code.

## Notifications and optional email

| Reminder type | Behaviour | Requirements |
|---|---|---|
| Browser notification | Reminds you while the tracker is open in that browser/device | Browser notification permission |
| Background push | Sends reminders when the app is not open | Firebase Cloud Messaging, VAPID public key, service worker and deployed scheduled Cloud Function |
| Daily email | Sends an optional email reminder | Verified Firebase Auth email, Resend account/domain, server-side secret and deployed email Cloud Function |

Scheduled Cloud Functions / Cloud Scheduler may require the Firebase / Google Cloud Blaze billing plan. Review current pricing before enabling them. See [notifications and optional email](docs/NOTIFICATIONS_EMAIL.md).

## Deploy to GitHub Pages

The repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`.

1. Push the project to the `main` branch of your GitHub repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **GitHub Actions** as the source.
4. Open the **Actions** tab to follow the deployment workflow.
5. If using Firebase Authentication, add the published GitHub Pages hostname to the Authorized domains list in your own Firebase project.

The workflow packages the static site into `_site`, and the asset paths are relative so the app can run from a repository subpath.

## Project structure

```text
roadmap-studio/
├── index.html
├── styles.css
├── app.js
├── data/
│   └── curriculum.json
├── assets/
│   └── icon.svg
├── sw.js
├── manifest.webmanifest
├── firestore.rules
├── firebase.json
├── functions/
│   ├── index.js
│   └── package.json
├── .github/workflows/
│   └── pages.yml
├── tests/
│   ├── validate-project.mjs
│   └── behavior-smoke.mjs
└── docs/
    ├── FIREBASE_SETUP.md
    ├── NOTIFICATIONS_EMAIL.md
    └── USING_AND_TESTING.md
```

## Resource library

The included resource library contains **224 unique GeeksforGeeks links**, including source-syllabus links and expanded topic-specific coverage for linked lists, trees, graphs and dynamic programming. Python competitive-programming setup references are kept separate from the optional full GFG Python foundation library.

External resources can move or become unavailable over time. Report broken links through [GitHub Issues](https://github.com/SachinUdupa578/roadmap-studio/issues).

## Privacy and data handling

- Without Firebase, progress is stored in the current browser's local storage.
- With Firebase, progress is stored under the signed-in user's UID in their own Firebase project.
- Gmail access is not required.
- Email reminders are opt-in and can be disabled in Settings.
- Do not commit Firebase service-account files, provider secrets or personal JSON backups.

## License status

No open-source license is specified in this README. Do not assume that the project is licensed for reuse. The repository owner should add a license only after deliberately choosing its terms.

---

<div align="center">

**Plan deliberately. Track honestly. Adapt without losing momentum.**

</div>
