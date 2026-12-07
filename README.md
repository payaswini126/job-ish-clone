# Hire-ish: a job-search tracker (educational clone of job-ish)

> **Educational clone.** Hire-ish is a learning project inspired by **[job-ish](https://job-ish.com)**, which I found on
> **[BetaList](https://betalist.com/startups/job-ish)** (US startups list). It is not affiliated with or endorsed by job-ish.
> All code, copy, illustrations and the "Hire-ish" name/mascot are original. No logos, images or text were copied.

## What the original does
job-ish is a tool that makes the job search "a little less painful". Its makers applied to 100+ jobs and found that Google
Sheets and Notion weren't built for tracking a job search, so they built a dedicated tracker that answers the classic
question: *"Wait, did I hear back from that company yet?"* (Note: when this clone was built in December 2026 the
job-ish.com domain showed a parked page, so the feature set below is my own take on the product idea from its BetaList listing.)

## Live demo
**https://job-ish-clone.vercel.app** (to be imported on Vercel, settings below)

No sign-up: every browser gets its own private demo workspace pre-filled with 16 sample applications (fictional companies).

## Features
- **Kanban pipeline**: Wishlist → Applied → Interviewing → Offer → Not this time. Drag cards between columns
  (mouse anywhere on the card, touch via the ⠿ handle, or the stage pills in the detail drawer).
- **Auto-dated timeline** for every application: stage changes, notes and follow-ups are logged with dates.
- **Follow-ups ("Did I hear back?")**: anything silent for 7+ days shows up with a silence meter; 14+ days is flagged
  *ghosted*. Log "I followed up" and it stays quiet for a week, or mark it "Heard back" / "Let it go" in one click.
- **Insights**: response rate, interview rate, offer rate, average days for a company to reply, pipeline per stage and
  applications sent per week (last 8 weeks).
- **Details drawer**: salary range, contact, job link, notes, priority (Maybe / Keen / Dream).
- **Search**, **add application** modal and **reset demo** button.
- **Playful landing page**: an interactive hero where application cards float around, dodge your cursor and speed up on
  scroll. Drag one and fling it into the *Offer zone* for confetti. Includes a googly-eyed briefcase mascot that follows
  your cursor, mono HUD labels, a "Scroll to continue" cue, and a sticky editorial story section with clip-path wipes.
  There are also a bento feature grid with tilt cards, marquee strips, count-ups and a frosted nav that shrinks on scroll.
- **Motion**: Lenis smooth scroll, fade/rise/blur reveals, View Transitions between pages and tabs, spring hovers,
  a sliding pill tab indicator. Everything respects `prefers-reduced-motion`.
- Responsive (390 px → desktop) and WCAG AA colour contrast.

## Tech stack
| Layer | Tech |
|---|---|
| Client | React 18, TypeScript, Vite, React Router, Lenis, Canvas 2D, View Transitions API, hand-written CSS |
| Server | Node.js, Express 4 (default-exported for Vercel), Zod validation |
| Data | SQLite via better-sqlite3 (`/tmp` on Vercel, seeded per workspace) |
| Tests | Vitest + Supertest (API + insight logic) |
| Deploy | Vercel: static client at `/`, Express as one Vercel Function (`api/index.ts`) at `/api/*` |

## API
All routes take an optional `x-workspace` header (the client generates one per browser; defaults to `demo`). A new
workspace is seeded with demo data on first use.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET / POST | `/api/applications` | List / create applications |
| PATCH / DELETE | `/api/applications/:id` | Edit / delete |
| POST | `/api/applications/:id/move` | Change stage (logs a timeline event) |
| POST | `/api/applications/:id/followup` | Log a follow-up (snoozes the nudge for 7 days) |
| GET | `/api/applications/:id/events` | Timeline |
| POST | `/api/applications/:id/notes` | Add a note |
| GET | `/api/followups` | Applications silent for 7+ days, oldest first |
| GET | `/api/stats` | Rates, per-stage counts, weekly activity |
| POST | `/api/reset` | Restore the demo data |

## Run locally
```bash
npm install
npm run dev        # API on :4100, web on :5174 (proxy /api)
npm test           # API + insights tests
npm run lint       # type-check server and client
npm run build      # production build of the client
```
Env vars (all optional): `PORT` (API port, default 4100), `WEB_PORT` (Vite port, default 5174),
`SQLITE_FILE` (default `server/data/hireish.sqlite`, or `/tmp/hireish.sqlite` on Vercel).

## Deploy on Vercel
1. Import `payaswini126/job-ish-clone` in Vercel and name the project **job-ish-clone**.
2. **Framework Preset:** Other (or whatever Vercel shows; `vercel.json` sets `"framework": null`). **Root Directory:** `./` (leave it empty; do not pick `client` or `server`). Leave the build, output and install overrides off.
3. **Environment variables:** none are required.
4. Deploy. `vercel.json` installs with `npm install`, builds only the client (`npm run build`) and serves `client/dist`. The Express app runs as one Vercel Function, `api/index.ts`, which imports `server/src/app.ts`. `/api/*` is rewritten to that function (Express still sees the `/api/...` path), and every other path falls back to `index.html`.

Note: on Vercel the SQLite file lives in `/tmp`, so demo data is ephemeral and re-seeded per server instance. That's fine for
a demo; a real deployment would swap in a hosted database (e.g. Postgres).

## Screenshots
| Landing | Board |
|---|---|
| ![Landing](docs/screenshots/landing-desktop.png) | ![Board](docs/screenshots/board-desktop.png) |
| ![Follow-ups](docs/screenshots/followups.png) | ![Insights](docs/screenshots/insights.png) |

| Detail drawer | Mobile landing | Mobile board |
|---|---|---|
| ![Drawer](docs/screenshots/drawer.png) | ![Mobile landing](docs/screenshots/landing-mobile.png) | ![Mobile board](docs/screenshots/board-mobile.png) |

## Credits
- Product idea: [job-ish](https://job-ish.com) · listing: [BetaList](https://betalist.com/startups/job-ish)
- Fonts: Space Grotesk, Instrument Serif, JetBrains Mono (Google Fonts)
- Built by Payaswini N as a portfolio learning project. MIT licensed (code only).
