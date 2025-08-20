# NetStat — Real-Time Network Statistics Dashboard

A lightweight local-first dashboard that visualizes bandwidth, latency, connected devices and Wi‑Fi/Network health in real time.

This repo contains two main parts:

- `backend/` — FastAPI server, OS-level collectors (psutil, pythonping, scapy, netsh/arp parsing), WebSocket endpoint `/ws/metrics` that streams JSON every ~2s.
- `frontend/` — Vite + React + MUI app. Connects to the backend WebSocket to render live metrics, includes a Start/Stop workflow, theme toggle and responsive cards.

Goals
- Local-first: collectors run on the machine where the backend runs and report that machine's network metrics.
- Easy demo: frontend can be hosted on Vercel while the backend runs locally and is exposed via `ngrok` for demos.

Quick links
- Backend entry: `backend/app/main.py`
- Frontend main: `frontend/src/App.jsx`

Requirements
- Python 3.11+ for backend
- Node 18+ / npm for frontend

Basic development workflow
1. Start backend (PowerShell):
```powershell
cd 'e:\my projects\netstat1\backend'
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
2. Start frontend (new terminal):
```powershell
cd 'e:\my projects\netstat1\frontend'
npm install
npm run dev
```
3. Open `http://localhost:5173` and press "Start Statistics".

Notes and caveats
- The backend collects system-level metrics. If you deploy the backend to a remote server it will report that server's metrics (not visitors').
- Some collectors require OS-specific tools and permissions (e.g., `netsh`, `libpcap` for scapy). Running inside containers/cloud may need extra packages or capabilities.
- For demos you can expose your local backend via `ngrok` and point the frontend `VITE_WS_URL` to the ngrok host.

If you plan to push this repo to GitHub, add a GitHub Actions workflow later for builds/tests and optionally add a `Dockerfile` (there is one in `backend/`) for containerized deploys.

----

If you'd like, I can also add a `DEPLOY.md` with step-by-step instructions for Vercel + ngrok and sample Fly.io notes — say the word and I'll add it to the repo.
"# Netstat" 
