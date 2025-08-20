import subprocess
import time
from ..models import SecurityInfo

def get_security_info(prev_devices=None):
    # ARP anomalies: duplicate IPs, MACs
    arp_anomalies = []
    new_devices = []
    suspicious_protocols = []
    notes = None
    try:
        output = subprocess.check_output(['arp', '-a'], encoding='utf-8')
        ips = set()
        macs = set()
        for line in output.splitlines():
            parts = line.split()
            if len(parts) >= 2:
                ip = parts[0]
                mac = parts[1]
                if ip in ips:
                    arp_anomalies.append(f"Duplicate IP: {ip}")
                else:
                    ips.add(ip)
                if mac in macs:
                    arp_anomalies.append(f"Duplicate MAC: {mac}")
                else:
                    macs.add(mac)
        # New device detection
        if prev_devices is not None:
            current_ips = {line.split()[0] for line in output.splitlines() if len(line.split()) >= 2}
            prev_ips = {d['ip'] for d in prev_devices}
            new_ips = current_ips - prev_ips
            new_devices = list(new_ips)
        # Suspicious protocols (placeholder)
        # Could scan for non-IPv4/IPv6/ARP, or known bad MACs
    except Exception:
        notes = "Could not parse ARP table."
    return SecurityInfo(
        wifi_security=None,  # Set in wifi collector
        arp_anomalies=arp_anomalies or None,
        new_devices=new_devices or None,
        suspicious_protocols=suspicious_protocols or None,
        notes=notes
    )
