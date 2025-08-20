from pydantic import BaseModel
from typing import List, Optional

class BandwidthStats(BaseModel):
    interface: str
    rx_bytes: int
    tx_bytes: int
    rx_rate: float  # bytes/sec
    tx_rate: float  # bytes/sec
    throughput: Optional[float]  # bytes/sec, avg over time
    packets_sent: Optional[int]
    packets_recv: Optional[int]
    error_in: Optional[int]
    error_out: Optional[int]
    utilization: Optional[float]  # percent
    protocol: Optional[str]
    status: Optional[str]  # up/down
    transmission_time: Optional[float]  # ms
    propagation_time: Optional[float]  # ms
    timestamp: float

class LatencyStats(BaseModel):
    target: str
    rtt_avg: float
    rtt_min: float
    rtt_max: float
    jitter: Optional[float]
    packet_loss: float
    timestamp: float

class DeviceInfo(BaseModel):
    ip: str
    mac: str
    hostname: Optional[str]
    device_type: Optional[str]
    protocol: Optional[str]

class WifiStats(BaseModel):
    ssid: str
    signal_strength: int  # dBm
    channel: Optional[int]
    bandwidth: Optional[float]
    tx_rate: Optional[float]
    rx_rate: Optional[float]
    security: Optional[str]  # WEP/WPA/WPA2/WPA3
    timestamp: float

class SecurityInfo(BaseModel):
    wifi_security: Optional[str]
    arp_anomalies: Optional[List[str]]
    new_devices: Optional[List[str]]
    suspicious_protocols: Optional[List[str]]
    notes: Optional[str]
