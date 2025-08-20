# NetStat

NetStat is a lightweight, local-first real-time network dashboard that visualizes bandwidth, latency, connected devices, and Wi‑Fi health from a machine running the backend collectors.

This repository contains two main parts:
- `frontend/` — Vite + React application that renders the dashboard and connects to a WebSocket endpoint for live metrics.
- `backend/` — FastAPI application that collects system network statistics and exposes a WebSocket endpoint at `/ws/metrics`.

Important: The frontend is designed to be deployed as a public static site (for example on Vercel). The backend collects OS-level network data and is intended to be run on a machine you control when you need live data. The frontend will show live values only when the backend is running and reachable.

Contents
- `frontend/` — React/Vite app
- `backend/` — FastAPI app
- `DEPLOY.md` — step-by-step deployment options and examples
- `frontend/.env` — local WebSocket configuration (ignored by git if you use `.env.local`)

Getting started (development)

1. Prerequisites

- Python 3.11+
- Node.js 18+ and npm
- Optional: `ngrok` if you want to expose your local backend to the public internet for demos

2. Run the backend (local)

Open a terminal and run:

```cmd
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

This starts the FastAPI backend on port 8000. Confirm it's running by visiting:

http://localhost:8000/

3. Run the frontend (local)

Open another terminal and run:

```cmd
cd frontend
npm install
npm run dev
```

The frontend reads `VITE_WS_URL` from `frontend/.env` at startup. For local development the default value is:

```
VITE_WS_URL=ws://localhost:8000/ws/metrics
```

If you change `.env`, restart the frontend dev server so Vite picks up the new variable.

Expose local backend for public testing (ngrok)

If you want someone to access your deployed frontend and have it show live data while your backend is running locally, use `ngrok`:

1. Start the backend locally (see above).
2. Start ngrok to forward the backend port: `ngrok http 8000`.
3. Use the HTTPS forwarding URL that ngrok prints (for example `https://abcd1234.ngrok-free.app`).
4. In your frontend deployment (Vercel), set `VITE_WS_URL` to `wss://<ngrok-host>/ws/metrics`.

Deploying the frontend to Vercel

1. Push the repository to your Git provider (GitHub recommended).
2. Import the `frontend` directory in Vercel during project creation.
3. Set the Environment Variable `VITE_WS_URL` in Vercel to point to your backend (ngrok URL or your permanent backend host).
4. Build command: `npm run build`, Output dir: `dist`.

Notes & best practices

- The backend uses OS-level collectors (libpcap/scapy, psutil). Running the backend inside restricted containers or serverless platforms may prevent certain collectors from functioning. For demos, running the backend on a machine you control and exposing it with `ngrok` is simplest.
- Use `wss://` when the frontend is served over HTTPS (Vercel). Browsers block mixing `https` pages and `ws://` (insecure).
- For production deployments consider securing the WebSocket endpoint (authentication) and locking CORS to your frontend origin in `backend/app/main.py`.

Troubleshooting

- Frontend shows "Connecting" but never receives data:
  - Ensure `VITE_WS_URL` in your environment points to the backend WebSocket endpoint.
  - If using a deployed frontend (https), make sure the WS URL uses `wss://`.
  - Verify the backend is running and reachable from the machine hosting the frontend.
  - Use the browser console to test the WebSocket connection manually:

```js
const ws = new WebSocket('wss://your-host/ws/metrics');
ws.onopen = () => console.log('OPEN');
ws.onmessage = e => console.log('MSG', e.data);
ws.onerror = e => console.error('ERR', e);
```

Contributing

If you'd like to contribute, open issues or pull requests against this repository. For changes that affect the public API or WebSocket message format, include a short migration note.

License

This project is provided as-is. Add a LICENSE file to declare a license.
