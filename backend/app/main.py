from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from .models import BandwidthStats, LatencyStats, DeviceInfo, WifiStats, SecurityInfo
from .collectors import bandwidth, latency, devices, wifi
from .collectors import get_security_info
from .utils import store
from typing import List, Optional
import asyncio
import json

app = FastAPI(title="Network Statistics Dashboard Backend")

# NOTE: For production, replace allow_origins with your frontend origin(s).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO: set to your frontend domain(s) in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory state for bandwidth rate calculation
prev_counters = None
prev_time = None
prev_devices = None

@app.get("/")
def read_root():
    return {"message": "Network Statistics Dashboard Backend is running."}

@app.get("/bandwidth", response_model=List[BandwidthStats])
def get_bandwidth():
    global prev_counters, prev_time
    stats, prev_counters, prev_time = bandwidth.get_bandwidth_stats(prev_counters, prev_time)
    for s in stats:
        store.append("bandwidth", s)
    return stats

@app.get("/latency", response_model=LatencyStats)
def get_latency(target: Optional[str] = "8.8.8.8"):
    stat = latency.get_latency_stats(target)
    store.append("latency", stat)
    return stat

@app.get("/devices", response_model=List[DeviceInfo])
def get_devices():
    devs = devices.get_connected_devices()
    for d in devs:
        store.append("devices", d)
    return devs

@app.get("/wifi", response_model=Optional[WifiStats])
def get_wifi():
    stat = wifi.get_wifi_stats()
    if stat:
        store.append("wifi", stat)
    return stat

@app.get("/security", response_model=SecurityInfo)
def get_security():
    global prev_devices
    devs = devices.get_connected_devices()
    sec = get_security_info(prev_devices)
    # Set Wi-Fi security from wifi collector
    wifi_stat = wifi.get_wifi_stats()
    if wifi_stat and hasattr(wifi_stat, 'security'):
        sec.wifi_security = wifi_stat.security
    prev_devices = [d.dict() for d in devs]
    return sec

@app.get("/history/{metric}")
def get_history(metric: str):
    return store.get(metric)

@app.websocket("/ws/metrics")
async def websocket_metrics(websocket: WebSocket):
    await websocket.accept()
    global prev_counters, prev_time, prev_devices
    try:
        while True:
            # Bandwidth
            stats, prev_counters, prev_time = bandwidth.get_bandwidth_stats(prev_counters, prev_time)
            bandwidth_data = [s.dict() for s in stats]
            # Latency
            latency_data = latency.get_latency_stats().dict()
            # Devices
            devs = devices.get_connected_devices()
            devices_data = [d.dict() for d in devs]
            # Wi-Fi
            wifi_stat = wifi.get_wifi_stats()
            wifi_data = wifi_stat.dict() if wifi_stat else None
            # Security
            sec = get_security_info(prev_devices)
            if wifi_stat and hasattr(wifi_stat, 'security'):
                sec.wifi_security = wifi_stat.security
            prev_devices = [d.dict() for d in devs]
            # Compose message
            message = {
                "bandwidth": bandwidth_data,
                "latency": latency_data,
                "devices": devices_data,
                "wifi": wifi_data,
                "security": sec.dict() if sec else None
            }
            await websocket.send_text(json.dumps(message))
            await asyncio.sleep(2)
    except Exception:
        await websocket.close()
