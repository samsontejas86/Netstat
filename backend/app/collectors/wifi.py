import subprocess
import re
import time
from ..models import WifiStats

def get_wifi_stats():
    try:
        output = subprocess.check_output(['netsh', 'wlan', 'show', 'interfaces'], encoding='utf-8')
        ssid = signal = channel = bandwidth = tx_rate = rx_rate = security = None
        for line in output.splitlines():
            if 'SSID' in line and 'BSSID' not in line:
                ssid = line.split(':')[1].strip()
            elif 'Signal' in line:
                signal = int(line.split(':')[1].replace('%','').strip())
            elif 'Channel' in line:
                channel = int(line.split(':')[1].strip())
            elif 'Receive rate (Mbps)' in line:
                rx_rate = float(line.split(':')[1].strip())
            elif 'Transmit rate (Mbps)' in line:
                tx_rate = float(line.split(':')[1].strip())
            elif 'Channel width' in line:
                bw = line.split(':')[1].strip()
                if '20' in bw:
                    bandwidth = 20.0
                elif '40' in bw:
                    bandwidth = 40.0
                elif '80' in bw:
                    bandwidth = 80.0
            elif 'Authentication' in line:
                sec = line.split(':')[1].strip().upper()
                if 'WPA3' in sec:
                    security = 'WPA3'
                elif 'WPA2' in sec:
                    security = 'WPA2'
                elif 'WPA' in sec:
                    security = 'WPA'
                elif 'WEP' in sec:
                    security = 'WEP'
                else:
                    security = sec
        if ssid and signal is not None:
            return WifiStats(
                ssid=ssid,
                signal_strength=signal,
                channel=channel,
                bandwidth=bandwidth,
                tx_rate=tx_rate,
                rx_rate=rx_rate,
                security=security,
                timestamp=time.time()
            )
    except Exception:
        pass
    return None
