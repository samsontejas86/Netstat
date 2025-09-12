# Deployment guide — NetStat

This document shows minimal, practical steps to deploy the frontend to Vercel (recommended) and options to host the backend (local + ngrok for demos, or remote via Docker/Fly/VPS).

Checklist
- [ ] Deploy frontend to Vercel and set `VITE_WS_URL` to a reachable backend WS URL.
- [ ] Run backend (locally or remote) and ensure `/ws/metrics` is reachable (wss if TLS).
- [ ] Configure backend CORS to allow your frontend domain in production.

Frontend (Vercel) — quick steps
1. Push your repo to GitHub if not already.
2. Go to https://vercel.com and import the repository (GitHub). Select the `frontend` folder as the project root.
3. In the Vercel import settings:
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add an Environment Variable named `VITE_WS_URL` with the WebSocket URL for your backend. Examples:
   - Local backend exposed with ngrok (recommended for demos):
     `wss://<your-ngrok-host>/ws/metrics`
   - Backend deployed to a real host with TLS (recommended for production):
     `wss://api.example.com/ws/metrics`
   - If you serve backend over plain HTTP and front and back are same origin (not typical on Vercel), use `ws://...`.
5. Deploy. After deploy finishes, open the site and click "Start Statistics".

Useful Vercel CLI (optional)
```cmd
cd "e:\my projects\netstat1\frontend"
npm i
npm run build
# Install vercel CLI if you want to push from terminal (optional)
npm i -g vercel
vercel --prod
```

Backend hosting options

Option A — Local backend + ngrok (no credit card)
- Good for demos. Keep the backend running on your machine and expose it with ngrok.
- Start backend (example):
```cmd
cd "e:\my projects\netstat1\backend"
python -m uvicorn app.main:app --reload --port 8000
```
- Start ngrok (you need ngrok installed):
```cmd
ngrok http 8000
# note the https forwarding URL, e.g. https://abcd1234.ngrok-free.app
```
- In Vercel set `VITE_WS_URL` to `wss://abcd1234.ngrok-free.app/ws/metrics` (use wss since ngrok provides TLS).
- Restart your Vercel deployment or trigger a redeploy after changing env vars.

Option B — Fly.io (long-running server, supports OS access)
- Fly.io is suitable for long-lived processes. It may require billing details for production.
- Using the provided `backend/Dockerfile` you can deploy with `flyctl`:
```cmd
cd "e:\my projects\netstat1\backend"
# install flyctl, login
flyctl launch  # follow prompts, it will detect Dockerfile
flyctl deploy
```
- Configure CORS in `backend/app/main.py` to allow your Vercel domain instead of `*`.

Option C — VPS / Docker registry
- Build a Docker image, push to registry, and run on a VPS or app service (DigitalOcean, Render, etc.). Ensure you expose port and have TLS.

Security & production notes
- CORS: replace `allow_origins=["*"]` with your actual frontend origin (e.g. `https://your-site.vercel.app`).
- TLS: Use `wss://` for production. Browsers block `ws://` from `https://` pages.
- Collectors: low-level collectors (scapy, libpcap) may need extra OS privileges; a hosted container may not support them—consider running the collector on a host you control.
- Secrets: For private backends, configure authentication (API key, token) and secure the websocket endpoint.

Verification checklist
- [ ] Backend `http://localhost:8000/` returns a JSON message.
- [ ] Browser console WS test works:
```js
const ws = new WebSocket('wss://<your-backend-host>/ws/metrics');
ws.onopen = () => console.log('OPEN');
ws.onmessage = (e) => console.log('MSG', e.data);
ws.onerror = (err) => console.error(err);
```
- [ ] Frontend shows "Live" and cards populate.

If you want I can:
- Add a small `frontend/vercel.json` or Vercel-specific config for rewrites (optional).
- Prepare a `backend/.env.example` and a snippet to securely set the frontend origin as an env var that `main.py` will read for CORS.
- Walk through deploying the backend to Fly.io step-by-step (I can run `flyctl` commands if you give me permission to run terminal commands here).

What's next
- Tell me which hosting option you want for the backend (Local + ngrok, Fly.io, or VPS), and I will either add a tiny helper file (env example / CORS change) and walk you through the exact commands, or run the terminal commands to deploy if you want me to. 
