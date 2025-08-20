from pythonping import ping
import time
from ..models import LatencyStats

def get_latency_stats(target="8.8.8.8", count=4, timeout=1):
    now = time.time()
    response = ping(target, count=count, timeout=timeout, verbose=False)
    rtts = [resp.time_elapsed_ms for resp in response._responses if resp.success]
    packet_loss = 1 - (len(rtts) / count)
    if rtts:
        rtt_avg = sum(rtts) / len(rtts)
        rtt_min = min(rtts)
        rtt_max = max(rtts)
        # Jitter: stddev of RTTs
        mean = rtt_avg
        jitter = (sum((x - mean) ** 2 for x in rtts) / len(rtts)) ** 0.5 if len(rtts) > 1 else 0.0
    else:
        rtt_avg = rtt_min = rtt_max = jitter = 0.0
    return LatencyStats(
        target=target,
        rtt_avg=rtt_avg,
        rtt_min=rtt_min,
        rtt_max=rtt_max,
        jitter=jitter,
        packet_loss=packet_loss,
        timestamp=now
    )
