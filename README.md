# Launch Dash

A minimal dashboard for upcoming rocket launches. The next scheduled flight is featured with a live countdown; the rest of the schedule sits below. Launch data comes from [Spaceflight Now](https://spaceflightnow.com/launch-schedule/).

## Features

- Live **D : H : M : S** countdown for the next launch with a known time
- Browser tab title updates with the countdown (and mission name when available)
- Expandable cards for launch time, site, and mission description
- Server-rendered list with hourly refresh (no API key required)

## Stack

- [Next.js 15](https://nextjs.org/) (App Router, Turbopack in dev)
- [React 19](https://react.dev/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/) for expand/collapse
- Spaceflight Now’s public `upcoming.json` manifest (same feed as their launch schedule page)

## Getting started

Requires [Bun](https://bun.sh/).

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables are required for the default setup. Copy `.env.example` to `.env` if you add config later.

## Scripts

| Command            | Description                          |
| ------------------ | ------------------------------------ |
| `bun dev`          | Start dev server (Turbopack)         |
| `bun run build`    | Production build                     |
| `bun start`        | Serve production build               |
| `bun run check`    | ESLint + TypeScript                  |
| `bun run lint`     | ESLint only                          |
| `bun run typecheck`| TypeScript only                      |
| `bun run format:write` | Format with Prettier             |

## Data

The upcoming manifest JSON is fetched from Spaceflight Now on the server. The home page revalidates every hour (`revalidate = 3600`). Launches without a known liftoff time show **TBD**; launches in the past show **PAST**.

## Project layout

```
src/
  app/           # Next.js routes and layout
  components/    # Launch card, document title countdown
  lib/           # Schedule fetch/parse, launch time helpers
  styles/        # Global CSS
```

Built from the [T3 App](https://create.t3.gg/) template (Next.js + TypeScript + Tailwind).
