from collections import defaultdict, deque
import threading

class HistoricalStore:
    def __init__(self, maxlen=3600):
        self.data = defaultdict(lambda: deque(maxlen=maxlen))
        self.lock = threading.Lock()

    def append(self, key, value):
        with self.lock:
            self.data[key].append(value)

    def get(self, key):
        with self.lock:
            return list(self.data[key])

store = HistoricalStore()
