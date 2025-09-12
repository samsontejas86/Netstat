# Network Statistics Dashboard - Metrics Calculation Guide

This document explains how each section in the Network Statistics Dashboard calculates its values.

## Table of Contents
1. [Bandwidth Section](#bandwidth-section)
2. [Throughput Section](#throughput-section)
3. [Packets Section](#packets-section)
4. [Errors Section](#errors-section)
5. [Transmission & Propagation Time](#transmission--propagation-time)
6. [Latency Section](#latency-section)
7. [Connected Devices](#connected-devices)
8. [Wi-Fi/Network Section](#wi-finetwork-section)
9. [Security Info](#security-info)

---

## Bandwidth Section

### What it shows:
- **Download Rate**: Real-time data receiving speed per interface
- **Upload Rate**: Real-time data sending speed per interface
- **Protocol**: Network protocol type (Wi-Fi, Ethernet, Other)
- **Utilization**: Percentage of maximum bandwidth used
- **Status**: Interface status (up/down)

### How it's calculated:
```python
# Data source: psutil.net_io_counters(pernic=True)
rx_rate = (current_rx_bytes - previous_rx_bytes) / time_difference
tx_rate = (current_tx_bytes - previous_tx_bytes) / time_difference
utilization = 100 * (rx_rate + tx_rate) * 8 / max_bandwidth_bps  # 1 Gbps default
protocol = "Wi-Fi" if "wi-fi" in interface_name else "Ethernet" if "eth" in interface_name else "Other"
```

### Units:
- **Rates**: Bytes per second (converted to B/s, KB/s, MB/s, GB/s for display)
- **Utilization**: Percentage (0-100%)

---

## Throughput Section

### What it shows:
- **Throughput**: Average data transfer rate per interface

### How it's calculated:
```python
throughput = (rx_rate + tx_rate) / 2  # Average of upload and download rates
```

### Units:
- **Throughput**: Bytes per second (converted to B/s, KB/s, MB/s, GB/s for display)

---

## Packets Section

### What it shows:
- **Packets Sent**: Total number of packets transmitted
- **Packets Received**: Total number of packets received

### How it's calculated:
```python
# Data source: psutil.net_io_counters(pernic=True)
packets_sent = data.packets_sent  # Cumulative total
packets_recv = data.packets_recv  # Cumulative total
```

### Units:
- **Count**: Number of packets (no unit conversion)

---

## Errors Section

### What it shows:
- **Input Errors**: Number of input errors on the interface
- **Output Errors**: Number of output errors on the interface

### How it's calculated:
```python
# Data source: psutil.net_io_counters(pernic=True)
error_in = getattr(data, 'errin', 0)   # Input errors
error_out = getattr(data, 'errout', 0) # Output errors
```

### Units:
- **Count**: Number of errors (no unit conversion)

---

## Transmission & Propagation Time

### What it shows:
- **Transmission Time**: Time to put all packet bits on the wire
- **Propagation Time**: Time for signal to travel the distance

### How it's calculated:
```python
# Constants
typical_packet_size = 1500 * 8  # bits (1500 bytes)
max_bandwidth_bps = 1_000_000_000  # 1 Gbps
propagation_speed = 2e8  # m/s (speed of light in fiber/copper)
typical_distance = 100  # meters (LAN distance)

# Calculations
transmission_time = (typical_packet_size) / (max(rx_rate, 1) * 8) * 1000  # ms
propagation_time = (typical_distance / propagation_speed) * 1000  # ms
```

### Units:
- **Transmission Time**: Milliseconds (ms)
- **Propagation Time**: Milliseconds (ms) - typically very small (0.0005 ms for 100m)

---

## Latency Section

### What it shows:
- **Average RTT**: Average round-trip time
- **Min RTT**: Minimum round-trip time
- **Max RTT**: Maximum round-trip time
- **Jitter**: Variation in latency (standard deviation)
- **Packet Loss**: Percentage of lost packets

### How it's calculated:
```python
# Data source: pythonping library
response = ping(target, count=4, timeout=1)
rtts = [resp.time_elapsed_ms for resp in response._responses if resp.success]

# Basic stats
rtt_avg = sum(rtts) / len(rtts)
rtt_min = min(rtts)
rtt_max = max(rtts)
packet_loss = 1 - (len(rtts) / count)

# Jitter calculation (standard deviation)
mean = rtt_avg
jitter = (sum((x - mean) ** 2 for x in rtts) / len(rtts)) ** 0.5
```

### Units:
- **RTT values**: Milliseconds (ms)
- **Jitter**: Milliseconds (ms)
- **Packet Loss**: Percentage (0-100%)

---

## Connected Devices

### What it shows:
- **IP Address**: Device IP address
- **MAC Address**: Device MAC address
- **Protocol**: Network protocol (IPv4/IPv6)

### How it's calculated:
```python
# Data source: Windows 'arp -a' command
output = subprocess.check_output(['arp', '-a'], encoding='utf-8')
for line in output.splitlines():
    match = re.match(r"^\s*([\d\.]+)\s+([\w-]+)\s+([\w\:\-]+)", line)
    if match:
        ip, _, mac = match.groups()
        protocol = "IPv4" if "." in ip else "IPv6"
```

### Units:
- **IP/MAC**: Network addresses (no unit conversion)

---

## Wi-Fi/Network Section

### What it shows:
- **SSID**: Network name
- **Signal Strength**: Signal quality in dBm
- **Channel**: Wi-Fi channel number
- **Bandwidth**: Channel width in MHz
- **Tx Rate**: Transmit rate in Mbps
- **Rx Rate**: Receive rate in Mbps
- **Overall Speed**: Combined Tx + Rx rate
- **Security**: Security protocol (WEP/WPA/WPA2/WPA3)

### How it's calculated:
```python
# Data source: Windows 'netsh wlan show interfaces' command
output = subprocess.check_output(['netsh', 'wlan', 'show', 'interfaces'], encoding='utf-8')

# Parse output for various fields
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
    elif 'Authentication' in line:
        # Parse security protocol
        sec = line.split(':')[1].strip().upper()
        if 'WPA3' in sec: security = 'WPA3'
        elif 'WPA2' in sec: security = 'WPA2'
        elif 'WPA' in sec: security = 'WPA'
        elif 'WEP' in sec: security = 'WEP'

# Overall speed calculation
overall_speed = tx_rate + rx_rate  # Mbps
```

### Units:
- **Signal Strength**: dBm (decibels relative to milliwatt)
- **Channel**: Channel number (no unit)
- **Bandwidth**: MHz (megahertz)
- **Rates**: Mbps (megabits per second)
- **Overall Speed**: Mbps (megabits per second)

---

## Security Info

### What it shows:
- **Wi-Fi Security**: Security protocol from Wi-Fi section
- **ARP Anomalies**: Duplicate IPs or MACs detected
- **New Devices**: Recently connected devices
- **Suspicious Protocols**: Unusual network protocols (placeholder)

### How it's calculated:
```python
# ARP Anomalies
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

# New Device Detection
if prev_devices is not None:
    current_ips = {line.split()[0] for line in output.splitlines() if len(line.split()) >= 2}
    prev_ips = {d['ip'] for d in prev_devices}
    new_ips = current_ips - prev_ips
    new_devices = list(new_ips)
```

### Units:
- **Security**: Protocol name (WEP/WPA/WPA2/WPA3)
- **Anomalies**: Text descriptions
- **New Devices**: IP addresses

---

## Data Collection Frequency

- **WebSocket Updates**: Every 2 seconds
- **Historical Storage**: In-memory with 3600 item limit (1 hour at 1-second intervals)
- **Ping Tests**: 4 packets per test, 1-second timeout

## Notes

1. **Platform Specific**: Some metrics (Wi-Fi stats, ARP table) are Windows-specific using `netsh` and `arp` commands
2. **Assumptions**: Transmission/propagation calculations use typical values (1500-byte packets, 1 Gbps max bandwidth, 100m LAN distance)
3. **Error Handling**: All collectors include try-catch blocks to handle missing data gracefully
4. **Real-time**: All calculations are performed in real-time based on current system state

## Troubleshooting

- **Zero values**: May indicate no network activity or interface not active
- **Missing data**: Check if backend has proper permissions to access network interfaces
- **Inconsistent values**: Network activity varies, so some fluctuation is normal
