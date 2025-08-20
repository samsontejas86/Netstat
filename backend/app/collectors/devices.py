import subprocess
import re
from ..models import DeviceInfo

def get_connected_devices():
    devices = []
    try:
        output = subprocess.check_output(['arp', '-a'], encoding='utf-8')
        for line in output.splitlines():
            match = re.match(r"^\s*([\d\.]+)\s+([\w-]+)\s+([\w\:\-]+)", line)
            if match:
                ip, _, mac = match.groups()
                protocol = "IPv4" if "." in ip else "IPv6"
                devices.append(DeviceInfo(ip=ip, mac=mac, hostname=None, device_type=None, protocol=protocol))
    except Exception:
        pass
    return devices
