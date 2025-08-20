import psutil
import time
from ..models import BandwidthStats

def get_bandwidth_stats(prev_counters=None, prev_time=None):
    counters = psutil.net_io_counters(pernic=True)
    now = time.time()
    stats = []
    max_bandwidth_bps = 1_000_000_000  # 1 Gbps default
    typical_packet_size = 1500 * 8  # bits
    propagation_speed = 2e8  # m/s (typical for copper/fiber)
    typical_distance = 100  # meters (LAN)
    if prev_counters and prev_time:
        dt = now - prev_time
        for iface, data in counters.items():
            if iface in prev_counters:
                rx_bytes = data.bytes_recv
                tx_bytes = data.bytes_sent
                rx_rate = (rx_bytes - prev_counters[iface].bytes_recv) / dt
                tx_rate = (tx_bytes - prev_counters[iface].bytes_sent) / dt
                throughput = (rx_rate + tx_rate) / 2
                packets_sent = data.packets_sent
                packets_recv = data.packets_recv
                errin = getattr(data, 'errin', 0)
                errout = getattr(data, 'errout', 0)
                utilization = 100 * (rx_rate + tx_rate) * 8 / max_bandwidth_bps
                protocol = "Wi-Fi" if "wi-fi" in iface.lower() or "wlan" in iface.lower() else ("Ethernet" if "eth" in iface.lower() or "lan" in iface.lower() else "Other")
                status = "up"  # psutil does not provide up/down directly
                transmission_time = (typical_packet_size) / (max(rx_rate, 1) * 8) * 1000  # ms
                propagation_time = (typical_distance / propagation_speed) * 1000  # ms
                stats.append(BandwidthStats(
                    interface=iface,
                    rx_bytes=rx_bytes,
                    tx_bytes=tx_bytes,
                    rx_rate=rx_rate,
                    tx_rate=tx_rate,
                    throughput=throughput,
                    packets_sent=packets_sent,
                    packets_recv=packets_recv,
                    error_in=errin,
                    error_out=errout,
                    utilization=utilization,
                    protocol=protocol,
                    status=status,
                    transmission_time=transmission_time,
                    propagation_time=propagation_time,
                    timestamp=now
                ))
    return stats, counters, now
