# Thinkly

Thinkly is a calm, premium AI chat app: a warm, minimal interface with a logo intro on every launch, conversation history, Markdown and code rendering, and model selection.

## Features

- Logo intro animation on every app open (mark rises, gold light sweep, wordmark reveal). Click or press a key to skip.
- Chat with Claude models (Sonnet 5.5, Opus 5.5, Haiku 5.5) through a secure server proxy
- Conversation history grouped by Today / Yesterday / Previous 7 days / Older, with search and delete
- Markdown rendering: headings, lists, bold/italic, inline code and code blocks with copy button
- Suggestion cards on the empty screen, auto-growing composer (Enter to send, Shift+Enter for a new line)
- Responsive layout: the sidebar becomes a slide-in drawer on small screens
- Respects `prefers-reduced-motion`
- Font: Plus Jakarta Sans (bundled locally via `@fontsource`, no external CDN)

## Getting started

You need two terminals.

```bash
npm install

# Terminal 1: API server (keeps your API key on the server)
ANTHROPIC_API_KEY=your_key_here npm run server

# Terminal 2: frontend
npm run dev
```

Then open the URL printed by Vite (usually http://localhost:5173).

Without `ANTHROPIC_API_KEY`, the app still opens and shows the full UI, but sending a message returns a clear message that the key is missing.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server (proxies `/api` to the API server) |
| `npm run server` | Start the Express API server on port 8787 (`PORT` to change) |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Preview the production build |

## Project structure

```
server/index.js          API proxy to Anthropic (holds the key, validates input)
src/App.jsx              App state, chat flow, layout
src/components/
  Splash.jsx             Logo intro animation
  Sidebar.jsx            Brand, new chat, search, history
  Composer.jsx           Message input
  Message.jsx            User and assistant messages
  Markdown.jsx           Safe Markdown renderer (no raw HTML)
  Icons.jsx              Inline SVG icons
src/lib/
  api.js                 Calls /api/chat
  store.js               localStorage persistence and date grouping
src/assets/              Logo, mark and wordmark (transparent PNG)
src/index.css            Design tokens, layout, animations
```

## Notes

- Conversations are stored in the browser's localStorage. Nothing is saved on the server.
- The API key is read only by `server/index.js`. Never put it in frontend code or commit a `.env` file.
- The current reply is not streamed; the typing indicator shows until the full answer arrives. Streaming can be added later.

## Use it on Android (installable app)

Thinkly is a Progressive Web App (PWA), so you can install it on a phone without an APK.

1. Deploy the app to a host that runs Node (for example Render, Railway or a VPS). Set the `ANTHROPIC_API_KEY` environment variable there. Build command: `npm install && npm run build`. Start command: `npm run server`. The server serves the built app and the API on one URL.
2. Open that HTTPS URL in Chrome on your Android phone.
3. Tap the menu (⋮) and choose **Install app** (or **Add to Home screen**).

The app then opens from its own icon, full screen, with the logo intro. Offline, it opens the last saved app shell, but chatting needs internet.

Note: `localhost` only works on the computer running the server. A phone needs the hosted URL.

## One-click start (no terminal needed)

- **Windows:** double-click `start-thinkly.bat`. Needs Node.js (https://nodejs.org, LTS version).
- **Mac/Linux:** run `./start-thinkly.sh` once after `chmod +x start-thinkly.sh`.

The script installs packages, builds the app, asks for your Anthropic API key if it is not already set, and shows the computer's IP for opening the app on your phone on the same Wi-Fi.

## Deploy on Render (free, from GitHub)

1. Go to https://dashboard.render.com > **New** > **Blueprint**, and connect the `thinkly` GitHub repo.
2. Render reads `render.yaml`. When asked, paste your `ANTHROPIC_API_KEY`, then **Apply**.
3. When the deploy finishes, open the `https://...onrender.com` URL on your phone's Chrome, and choose **Install app**.

## Accounts, login codes and limits

- **Login:** the app opens on a login screen. Every login needs a 6-digit code (OTP) sent to an email or a phone number. There are no passwords.
- **Free guest account:** "Continue as free guest" needs no login. The device gets a free account. One network can create up to 10 guest accounts per day.
- **Free account (with login):** created with a name, an email or phone number, and the code. Guests must log in with email or phone to subscribe. Free accounts get **15 chats per day** and **3 image creations per day**.
- **Paid plans (Pro, Max):** more images per day, and unlimited chats. Payment is not connected yet, so the plan switch is a demo.
- Limits are enforced on the server (`server/limits.js`), so they cannot be bypassed in the browser. The day resets at midnight India time.
- Accounts and sessions are stored in `data/db.json` on the server. This folder is git-ignored. On hosting without a persistent disk, accounts are lost on each redeploy.

### Server settings (environment variables)

| Variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Chat replies (required for chat) |
| `OPENAI_API_KEY` | Image creation (required for images). Optional: `IMAGE_MODEL` (default `gpt-image-1`) |
| `EMAIL_PROVIDER` | `console` (default, prints codes in the server log) or `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Needed when `EMAIL_PROVIDER=resend` |
| `SMS_PROVIDER` | `console` (default) or `twilio` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | Needed when `SMS_PROVIDER=twilio` |
| `THINKLY_DATA_DIR` | Where `db.json` and images are stored (default `data/`) |

For Indian phone numbers, SMS sending needs DLT registration before messages are delivered.
