# Zenith Tracker

![TypeScript](https://img.shields.io/badge/TypeScript-99.2%25-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=1b1b1b)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=1b1b1b)

Zenith Tracker is an aesthetic full-stack discipline and productivity dashboard for planning focused work, building habits, reviewing consistency, and staying accountable.

It combines day-wise time blocking, a 31-day habit matrix, a 365-day consistency heatmap, Pomodoro-style focus sessions, ambient audio, Google Calendar integration, and Gemini-powered coaching.

## Features

- **Daily dashboard** — Review priorities, schedules, habits, focus progress, streaks, and live status.
- **Time-block planning** — Plan the day with categorized blocks and track planned, active, completed, and missed tasks.
- **31-day habit matrix** — Record daily habit completions across a full month.
- **365-day heatmap** — Visualize long-term consistency and performance trends.
- **Focus timer** — Run focused sessions with timer controls and distraction-resistant modes.
- **Web Audio focus engine** — Mix ambient sound layers, including rain, fire, wind, brown noise, and keyboard effects.
- **Picture-in-Picture** — Keep the focus timer visible while working in other applications.
- **Gemini AI coaching** — Receive personalized chat, morning kickoff plans, and nightly retrospectives.
- **Firebase sync** — Authenticate users and persist app data with Firebase Authentication and Cloud Firestore.
- **Google Calendar sync** — Import or connect calendar data for a more complete daily schedule.
- **Analytics** — Explore productivity patterns, category totals, streaks, and focus statistics.
- **Weekly and nightly reviews** — Reflect on completed work and generate schedule recommendations.
- **Social sharing** — Share selected progress and profile information.
- **PWA-ready experience** — Install the application as an app-like experience where supported.

## Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4, custom CSS |
| UI and motion | Lucide React, Motion |
| Charts | Recharts |
| Backend | Express, TypeScript |
| AI | Google Gemini API via `@google/genai` |
| Database and auth | Firebase Authentication, Cloud Firestore |
| Audio | Web Audio API |
| Package manager | Bun (lockfile included), npm-compatible |

## Project Structure

```text
zenith-tracker/
├── public/                 # Static assets and PWA resources
├── src/
│   ├── components/         # Dashboard and feature-specific React views
│   ├── firebase/           # Firebase configuration and data access
│   ├── lib/                # Shared utilities
│   ├── services/           # Auth, calendar, notifications, sound, and live-time services
│   ├── workers/            # Web workers
│   ├── App.tsx             # Main application shell
│   ├── data.ts             # Default/application data
│   ├── types.ts            # Shared TypeScript types
│   └── main.tsx            # React entry point
├── server.ts               # Express server and Gemini API endpoints
├── firestore.rules         # Cloud Firestore security rules
├── firebase-*.json          # Firebase app configuration and blueprint
├── vite.config.ts          # Vite configuration
└── package.json
```

## Getting Started

### Primitives

- Node.js 20 or later
- Bun or npm
- A Firebase project
- A Google Gemini API key for AI features

### 1. Clone the repository

```bash
git clone https://github.com/Abhijeet5252-art/zenith-tracker.git
cd zenith-tracker
```

### 2. Install dependencies

Using Bun:

```bash
bun install
```

Or using npm:

```bash
npm install
```

### 3. Configure environment variables

Copy the example file:

```bash
cp .env.example .env
```

Set:

```dotenv
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

`GEMINI_API_KEY` enables live Gemini responses. Zenith Tracker provides heuristic fallback responses when the key is absent or an AI request fails.

### 4. Configure Firebase

The repository includes `firebase-applet-config.json` and `src/firebase/config.ts`. For your own Firebase project:

1. Create a web app in Firebase Console.
2. Enable the authentication providers used by the app.
3. Create a Cloud Firestore database.
4. Update the Firebase configuration in `src/firebase/config.ts` or supply the corresponding applet configuration.
5. Deploy `firestore.rules` to your Firebase project.

Firebase configuration values used by a web client are not secret. Restrict and validate access through Authentication and Firestore rules.

### 5. Run locally

Using Bun:

```bash
bun run dev
```

Or using npm:

```bash
npm run dev
```

The Express and Vite development server runs at:

```text
http://localhost:3000
```

## Available Scripts

| Command | Description |
| --- | --- |
| `bun run dev` / `npm run dev` | Start the combined Express/Vite development server |
| `bun run build` / `npm run build` | Build the client and bundle the server |
| `bun run start` / `npm start` | Run the production server from `dist/server.cjs` |
| `bun run preview` / `npm run preview` | Preview the Vite build |
| `bun run lint` / `npm run lint` | Run TypeScript type checking |
| `bun run clean` / `npm run clean` | Remove generated build output |

## Production Build

```bash
npm run build
NODE_ENV=production npm start
```

Set `GEMINI_API_KEY` and `APP_URL` in the production environment before starting the server.

The production server:

- Serves hashed Vite assets from `dist`.
- Supports SPA routing with an HTML fallback.
- Serves API routes on the same Express process.
- Uses cache headers for assets and revalidates manifest and icon resources.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server health and uptime |
| `POST` | `/api/ai/chat` | Multi-turn Gemini coaching and optional grounded search |
| `POST` | `/api/ai/coach` | Context-aware accountability coaching |
| `POST` | `/api/ai/debrief` | Evening retrospective and tomorrow's schedule proposal |
| `POST` | `/api/ai/kickoff` | Morning action plan and motivational kickoff |

## Firebase and Security

- Use `firestore.rules` as the baseline for data authorization.
- Configure Authentication providers in Firebase Console.
- Add the deployed domain to the Firebase authorized domains list.
- Keep private credentials outside browser-bundled code.
- Restrict Gemini API usage with appropriate API-key restrictions and server-side secret handling.

## Deployment Notes

The application can be deployed to a Node-compatible host that supports a persistent Express process. A production deployment should:

1. Install dependencies and run `npm run build`.
2. Set `NODE_ENV=production`.
3. Provide `GEMINI_API_KEY` and `APP_URL`.
4. Allow inbound traffic to port `3000`, or adapt the server to the host's `PORT` environment convention.
5. Configure Firebase authorized domains and Firestore rules.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes and run `npm run lint`.
4. Build the project with `npm run build`.
5. Open a pull request with a clear summary and testing notes.

## License

A license has not yet been specified for this repository.
