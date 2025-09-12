import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import DevicesIcon from '@mui/icons-material/Devices';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LanIcon from '@mui/icons-material/Lan';
import SecurityIcon from '@mui/icons-material/Security';
import SpeedIcon from '@mui/icons-material/Speed';
import WifiIcon from '@mui/icons-material/Wifi';
import { Alert, AppBar, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container, CssBaseline, Divider, IconButton, Paper, Stack, Toolbar, Tooltip, Typography } from "@mui/material";
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import Masonry from 'react-masonry-css';

// Frontend will use Vite env variable VITE_WS_URL when building for production.
// If not set, default to same-origin websocket path so it works when frontend and backend are co-hosted.
const WS_URL = import.meta.env.VITE_WS_URL || ((window.location.protocol === 'https:' ? 'wss://' : 'ws://') + window.location.host + '/ws/metrics');

function formatBytes(bytes) {
  if (bytes === 0) return "0 B/s";
  const k = 1024;
  const sizes = ["B/s", "KB/s", "MB/s", "GB/s", "TB/s"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getLatencyRating(rtt) {
  if (rtt < 30) return { label: "Low", color: "success" };
  if (rtt < 70) return { label: "Moderate", color: "warning" };
  return { label: "High", color: "error" };
}

function getSignalRating(signal) {
  if (signal > 70) return { label: "Excellent", color: "success" };
  if (signal > 40) return { label: "Good", color: "primary" };
  if (signal > 20) return { label: "Weak", color: "warning" };
  return { label: "Poor", color: "error" };
}

function getDeviceRating(count) {
  if (count <= 5) return { label: "Low", color: "success" };
  if (count <= 15) return { label: "Normal", color: "primary" };
  if (count <= 30) return { label: "High", color: "warning" };
  return { label: "Crowded", color: "error" };
}

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

function AnimatedNumber({ value, decimals = 2, color }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    setDisplay(value);
  }, [value]);
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.3 }}
      style={{ color, fontWeight: 600 }}
    >
      {typeof value === "number" ? value.toFixed(decimals) : value}
    </motion.span>
  );
}

function App() {
  const [mode, setMode] = useState(() => localStorage.getItem('theme') || 'light');
  const colorMode = {
    toggle: () => setMode((m) => {
      const next = m === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', next);
      return next;
    })
  };
  const theme = useMemo(() => createTheme({ palette: { mode } }), [mode]);
  const [stats, setStats] = useState({});
  const [started, setStarted] = useState(false);
  const [wsState, setWsState] = useState('closed'); // 'connecting' | 'open' | 'closed' | 'error'
  const [showAllBandwidth, setShowAllBandwidth] = useState(false);
  const [showAllDevices, setShowAllDevices] = useState(false);
  const [showAllThroughput, setShowAllThroughput] = useState(false);
  const [showAllPackets, setShowAllPackets] = useState(false);
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [showAllTransmission, setShowAllTransmission] = useState(false);

  const wsRef = useRef(null);
  const didOpenRef = useRef(false);
  const [serverError, setServerError] = useState(null);
  useEffect(() => {
    if (!started) return;
    setWsState('connecting');
    setServerError(null);
    didOpenRef.current = false;
    wsRef.current = new WebSocket(WS_URL);
    wsRef.current.onopen = () => setWsState('open');
    wsRef.current.onclose = () => setWsState('closed');
    wsRef.current.onerror = () => setWsState('error');
    wsRef.current.onmessage = (e) => setStats(JSON.parse(e.data));
    return () => {
      try { wsRef.current && wsRef.current.close(); } catch (e) {}
      wsRef.current = null;
      setWsState('closed');
    };
  }, [started]);

  function stopStats() {
    if (wsRef.current) {
      try { wsRef.current.close(); } catch (e) {}
    }
    setStarted(false);
    setStats({});
  }

  // react to websocket lifecycle more precisely
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    const onOpen = () => {
      didOpenRef.current = true;
      setServerError(null);
      setWsState('open');
    };
    const onError = () => {
      setServerError('Server is down locally');
      setWsState('error');
    };
    const onClose = () => {
      if (!didOpenRef.current) setServerError('Server is down locally');
      setWsState('closed');
    };
    ws.addEventListener('open', onOpen);
    ws.addEventListener('error', onError);
    ws.addEventListener('close', onClose);
    return () => {
      ws.removeEventListener('open', onOpen);
      ws.removeEventListener('error', onError);
      ws.removeEventListener('close', onClose);
    };
  }, [wsRef.current]);

  // Helper: detect primary network type and return title + icon component
  function detectNetworkType({ wifi, bandwidth, devices }) {
    // prioritize explicit wifi info
    if (wifi && wifi.ssid) return { type: 'wifi', title: 'Wi‑Fi', icon: <WifiIcon color="primary" sx={{ mr: 1 }} /> };
    // check interface protocol strings for ethernet-like names
    if (bandwidth && bandwidth.length) {
      const proto = (bandwidth[0].protocol || '').toLowerCase();
      const iface = (bandwidth[0].interface || '').toLowerCase();
      if (proto.includes('ether') || iface.includes('eth') || iface.includes('en')) return { type: 'ethernet', title: 'Ethernet', icon: <LanIcon color="primary" sx={{ mr: 1 }} /> };
      if (proto.includes('ppp') || iface.includes('ppp') || iface.includes('vpn') || iface.includes('tun') ) return { type: 'vpn', title: 'VPN', icon: <DevicesIcon color="primary" sx={{ mr: 1 }} /> };
      if (iface.includes('rmnet') || iface.includes('wwan') || proto.includes('mobile') || proto.includes('cell')) return { type: 'mobile', title: 'Mobile', icon: <DevicesIcon color="primary" sx={{ mr: 1 }} /> };
    }
    // fallback to devices present
    if (devices && devices.length) return { type: 'network', title: 'Network', icon: <DevicesIcon color="primary" sx={{ mr: 1 }} /> };
    return { type: 'unknown', title: 'Network', icon: <DevicesIcon color="primary" sx={{ mr: 1 }} /> };
  }

  function attemptReconnect() {
    // quick toggle to force re-creation of websocket
    try { wsRef.current && wsRef.current.close(); } catch (e) {}
    // toggle started to retrigger effect
    setStarted(false);
    setTimeout(() => setStarted(true), 300);
  }

  const { bandwidth = [], latency = {}, devices = [], wifi = {}, security = {} } = stats;

  // Masonry breakpoints
  const breakpointColumnsObj = {
    default: 4,
    1200: 3,
    900: 2,
    600: 1
  };

  // Sort bandwidth interfaces by descending max(rx_rate, tx_rate)
  const sortedBandwidth = [...bandwidth].sort((a, b) => {
    const aMax = Math.max(a.rx_rate, a.tx_rate);
    const bMax = Math.max(b.rx_rate, b.tx_rate);
    return bMax - aMax;
  });
  const bandwidthToShow = showAllBandwidth ? sortedBandwidth : sortedBandwidth.slice(0, 5);
  const throughputToShow = showAllThroughput ? sortedBandwidth : sortedBandwidth.slice(0, 5);
  const packetsToShow = showAllPackets ? sortedBandwidth : sortedBandwidth.slice(0, 5);
  const errorsToShow = showAllErrors ? sortedBandwidth : sortedBandwidth.slice(0, 5);
  const devicesToShow = showAllDevices ? devices : devices.slice(0, 5);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ bgcolor: 'background.default', color: 'text.primary', minHeight: "100vh", pb: 6 }}>
        <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box display="flex" alignItems="center">
            <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>N</Avatar>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>NetStat</Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={2}>
            <IconButton sx={{ ml: 1 }} onClick={() => colorMode.toggle()} color="inherit">
              {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
            </IconButton>
            {started ? (
              <>
                <Chip label={wsState === 'open' ? 'Live' : wsState === 'connecting' ? 'Connecting' : wsState === 'error' ? 'Error' : 'Stopped'} color={wsState === 'open' ? 'success' : wsState === 'error' ? 'error' : 'default'} size="small" />
                <Button variant="outlined" size="small" onClick={stopStats}>Stop</Button>
              </>
            ) : null}
          </Box>
        </Toolbar>
      </AppBar>
  <Container maxWidth={false} sx={{ px: { xs: 2, sm: 4, md: 6 } }}>
  {!started ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Paper elevation={3} sx={{ p: 6, borderRadius: 3, bgcolor: 'background.paper', maxWidth: 1100, mx: 'auto' }}>
              <Typography variant="h2" fontWeight={900} mb={1} sx={{ letterSpacing: 1, color: 'text.primary' }}>
                Real-Time Network Dashboard
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 800, mx: 'auto', mb: 3 }}>
                Visualize bandwidth, latency, connected devices, and Wi‑Fi health for your machine. Lightweight, local-first, and real-time.
              </Typography>
              <Box display="flex" justifyContent="center" gap={2}>
                <Button variant="contained" size="large" onClick={() => setStarted(true)}>Start Statistics</Button>
                <Button variant="outlined" size="large" onClick={() => window.open('https://github.com', '_blank')}>Learn More</Button>
              </Box>
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Made by Samson Tejas
                </Typography>
                <Button size="small" variant="text" onClick={() => window.open('https://samsontejas.vercel.app/', '_blank')}>
                  View more of my work
                </Button>
              </Box>
            </Paper>
          </Box>
        ) : (
          <>
            {serverError && (
              <Box sx={{ mb: 2 }}>
                <Alert
                  severity="error"
                  action={<Button color="inherit" size="small" onClick={attemptReconnect}>RETRY</Button>}
                  onClose={() => setServerError(null)}
                >
                  {serverError}. Showing last available data where possible.
                </Alert>
              </Box>
            )}
            <Typography variant="h4" fontWeight={800} mb={3} sx={{ letterSpacing: 0.6, color: 'text.primary', textAlign: "center" }}>
              Live Network Statistics
            </Typography>
            <Masonry
              breakpointCols={breakpointColumnsObj}
              className="my-masonry-grid"
              columnClassName="my-masonry-grid_column"
              style={{ display: 'flex', gap: 24 }}
            >
          {/* Primary Network Card - adapt title & icon based on connection type */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  {/** choose icon/title dynamically */}
                  {(() => {
                    const detected = detectNetworkType({ wifi, bandwidth, devices });
                    return (
                      <>
                        {detected.icon}
                        <Typography variant="h6">{detected.title}</Typography>
                      </>
                    );
                  })()}
                  <Tooltip title="Shows your current primary connection details and security."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>Signal strength, speed, and security affect your network experience.</Typography>
                <Divider sx={{ mb: 1 }} />
                {wifi && wifi.ssid ? (
                  <>
                    <Typography variant="subtitle2" color="text.secondary">SSID: {wifi.ssid}</Typography>
                    <Typography variant="body2">Signal: <AnimatedNumber value={wifi.signal_strength} color={getSignalRating(wifi.signal_strength).color} /> dBm</Typography>
                    <Typography variant="body2">Channel: {wifi.channel}</Typography>
                    <Typography variant="body2">Bandwidth: {wifi.bandwidth} MHz</Typography>
                    <Typography variant="body2">Tx Rate: {wifi.tx_rate ? `${wifi.tx_rate} Mbps` : 'N/A'}</Typography>
                    <Typography variant="body2">Rx Rate: {wifi.rx_rate ? `${wifi.rx_rate} Mbps` : 'N/A'}</Typography>
                    <Typography variant="body2" color="primary.main" fontWeight={600}>
                      Overall Speed: {wifi.tx_rate && wifi.rx_rate ? `${(wifi.tx_rate + wifi.rx_rate).toFixed(1)} Mbps` : 'N/A'}
                    </Typography>
                    <Typography variant="body2">Security: <Chip label={wifi.security || 'Unknown'} color={wifi.security === 'WPA3' ? 'success' : wifi.security === 'WPA2' ? 'primary' : wifi.security === 'WPA' ? 'warning' : wifi.security === 'WEP' ? 'error' : 'default'} size="small" /></Typography>
                    <Chip label={getSignalRating(wifi.signal_strength).label} color={getSignalRating(wifi.signal_strength).color} size="small" sx={{ mt: 0.5 }} />
                  </>
                ) : bandwidth && bandwidth.length ? (
                  <>
                    <Typography variant="subtitle2" color="text.secondary">Interface: {bandwidth[0].interface}</Typography>
                    <Typography variant="body2">Download: <span style={{ color: '#1976d2', fontWeight: 600 }}>{formatBytes(bandwidth[0].rx_rate)}</span></Typography>
                    <Typography variant="body2">Upload: <span style={{ color: '#388e3c', fontWeight: 600 }}>{formatBytes(bandwidth[0].tx_rate)}</span></Typography>
                    <Typography variant="body2">Utilization: {bandwidth[0].utilization ? bandwidth[0].utilization.toFixed(2) : 0}%</Typography>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">No network data available.</Typography>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Bandwidth Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <SpeedIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Bandwidth</Typography>
                  <Tooltip title="Shows real-time upload/download speeds for each network interface."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>How fast your network is transferring data right now.</Typography>
                <Divider sx={{ mb: 1 }} />
                {bandwidthToShow.length === 0 ? <CircularProgress /> : bandwidthToShow.map((iface) => (
                  <Box key={iface.interface} mb={1}>
                    <Typography variant="subtitle2" color="text.secondary">{iface.interface} ({iface.protocol})</Typography>
                    <Typography variant="body2" color="primary.main">
                      Download: <span style={{ color: '#1976d2', fontWeight: 600 }}>{formatBytes(iface.rx_rate)}</span>
                    </Typography>
                    <Typography variant="body2" color="success.main">
                      Upload: <span style={{ color: '#388e3c', fontWeight: 600 }}>{formatBytes(iface.tx_rate)}</span>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Utilization: {iface.utilization ? iface.utilization.toFixed(2) : 0}% | Status: {iface.status}
                    </Typography>
                  </Box>
                ))}
                {sortedBandwidth.length > 5 && (
                  <Button size="small" onClick={() => setShowAllBandwidth(v => !v)} sx={{ mt: 1 }}>
                    {showAllBandwidth ? "Show Less" : `Show More (${sortedBandwidth.length - 5})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Latency Card (with Jitter) */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <LanIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Latency</Typography>
                  <Tooltip title="Measures the time it takes for data to travel to a server and back. Jitter is the variation in latency."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>Lower latency and jitter mean smoother online experience.</Typography>
                <Divider sx={{ mb: 1 }} />
                {latency.rtt_avg === undefined ? <CircularProgress /> : (
                  <>
                    <Typography variant="subtitle2" color="text.secondary">Target: {latency.target}</Typography>
                    <Typography variant="body2">
                      Avg RTT: <AnimatedNumber value={latency.rtt_avg} color="#1976d2" /> ms
                    </Typography>
                    <Typography variant="body2">Min RTT: <AnimatedNumber value={latency.rtt_min} color="#388e3c" /> ms</Typography>
                    <Typography variant="body2">Max RTT: <AnimatedNumber value={latency.rtt_max} color="#d32f2f" /> ms</Typography>
                    <Typography variant="body2">
                      Jitter: <AnimatedNumber value={latency.jitter} color="#ffa000" /> ms
                    </Typography>
                    <Typography variant="body2">
                      Packet Loss: <AnimatedNumber value={latency.packet_loss * 100} decimals={1} color={latency.packet_loss > 0 ? "#d32f2f" : "#388e3c"} />%
                    </Typography>
                    <Chip label={getLatencyRating(latency.rtt_avg).label} color={getLatencyRating(latency.rtt_avg).color} size="small" sx={{ mt: 0.5 }} />
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Devices Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <DevicesIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Connected Devices</Typography>
                  <Tooltip title="Lists all devices currently detected on your network. Protocol: IPv4/IPv6."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>More devices can mean more network congestion.</Typography>
                <Divider sx={{ mb: 1 }} />
                {devicesToShow.length === 0 ? <CircularProgress /> : (
                  <Box>
                    {devicesToShow.map((dev, i) => (
                      <Box key={dev.mac + i} display="flex" alignItems="center" mb={0.5}>
                        <LanIcon color="action" sx={{ fontSize: 18, mr: 1 }} />
                        <Typography variant="body2" sx={{ mr: 1 }}>{dev.ip}</Typography>
                        <Typography variant="caption" color="text.secondary">{dev.mac} ({dev.protocol})</Typography>
                      </Box>
                    ))}
                    <Chip label={getDeviceRating(devices.length).label} color={getDeviceRating(devices.length).color} size="small" sx={{ mt: 1 }} />
                  </Box>
                )}
                {devices.length > 5 && (
                  <Button size="small" onClick={() => setShowAllDevices(v => !v)} sx={{ mt: 1 }}>
                    {showAllDevices ? "Show Less" : `Show More (${devices.length - 5})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Security Info Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <SecurityIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Security Info</Typography>
                  <Tooltip title="Network security events, ARP anomalies, new devices, suspicious protocols."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>Monitor for unusual or potentially insecure network activity.</Typography>
                <Divider sx={{ mb: 1 }} />
                {security ? (
                  <Stack spacing={1}>
                    {security.wifi_security && <Typography variant="body2">Wi-Fi Security: <Chip label={security.wifi_security} color={security.wifi_security === 'WPA3' ? 'success' : security.wifi_security === 'WPA2' ? 'primary' : security.wifi_security === 'WPA' ? 'warning' : security.wifi_security === 'WEP' ? 'error' : 'default'} size="small" /></Typography>}
                    {security.arp_anomalies && security.arp_anomalies.map((a, i) => <Typography key={i} variant="body2" color="error">ARP: {a}</Typography>)}
                    {security.new_devices && security.new_devices.map((d, i) => <Typography key={i} variant="body2" color="warning.main">New Device: {d}</Typography>)}
                    {security.suspicious_protocols && security.suspicious_protocols.map((p, i) => <Typography key={i} variant="body2" color="error">Suspicious Protocol: {p}</Typography>)}
                    {security.notes && <Typography variant="caption" color="text.secondary">{security.notes}</Typography>}
                  </Stack>
                ) : <CircularProgress />}
              </CardContent>
            </Card>
          </motion.div>

          {/* Throughput Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <SpeedIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Throughput</Typography>
                  <Tooltip title="Average data transferred per second (bytes/sec) for each interface."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>How much data is actually moving through your network.</Typography>
                <Divider sx={{ mb: 1 }} />
                {throughputToShow.length === 0 ? <CircularProgress /> : throughputToShow.map((iface) => (
                  <Box key={iface.interface} mb={1}>
                    <Typography variant="subtitle2" color="text.secondary">{iface.interface}</Typography>
                    <Typography variant="body2" color="primary.main">
                      Throughput: <span style={{ color: '#1976d2', fontWeight: 600 }}>{formatBytes(iface.throughput || 0)}</span>
                    </Typography>
                  </Box>
                ))}
                {sortedBandwidth.length > 5 && (
                  <Button size="small" onClick={() => setShowAllThroughput(v => !v)} sx={{ mt: 1 }}>
                    {showAllThroughput ? "Show Less" : `Show More (${sortedBandwidth.length - 5})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Packets Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <SpeedIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Packets</Typography>
                  <Tooltip title="Number of packets sent and received per interface."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>Tracks network activity at the packet level.</Typography>
                <Divider sx={{ mb: 1 }} />
                {packetsToShow.length === 0 ? <CircularProgress /> : packetsToShow.map((iface) => (
                  <Box key={iface.interface} mb={1}>
                    <Typography variant="subtitle2" color="text.secondary">{iface.interface}</Typography>
                    <Typography variant="body2" color="primary.main">
                      Sent: <span style={{ color: '#1976d2', fontWeight: 600 }}>{iface.packets_sent}</span>
                    </Typography>
                    <Typography variant="body2" color="success.main">
                      Received: <span style={{ color: '#388e3c', fontWeight: 600 }}>{iface.packets_recv}</span>
                    </Typography>
                  </Box>
                ))}
                {sortedBandwidth.length > 5 && (
                  <Button size="small" onClick={() => setShowAllPackets(v => !v)} sx={{ mt: 1 }}>
                    {showAllPackets ? "Show Less" : `Show More (${sortedBandwidth.length - 5})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Errors Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <SpeedIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Errors</Typography>
                  <Tooltip title="Input/output errors per interface."><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: '#888' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>Tracks network errors that may indicate issues.</Typography>
                <Divider sx={{ mb: 1 }} />
                {errorsToShow.length === 0 ? <CircularProgress /> : errorsToShow.map((iface) => (
                  <Box key={iface.interface} mb={1}>
                    <Typography variant="subtitle2" color="text.secondary">{iface.interface}</Typography>
                    <Typography variant="body2" color="error.main">
                      Input Errors: <span style={{ color: '#d32f2f', fontWeight: 600 }}>{iface.error_in}</span>
                    </Typography>
                    <Typography variant="body2" color="error.main">
                      Output Errors: <span style={{ color: '#d32f2f', fontWeight: 600 }}>{iface.error_out}</span>
                    </Typography>
                  </Box>
                ))}
                {sortedBandwidth.length > 5 && (
                  <Button size="small" onClick={() => setShowAllErrors(v => !v)} sx={{ mt: 1 }}>
                    {showAllErrors ? "Show Less" : `Show More (${sortedBandwidth.length - 5})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Transmission/Propagation Time Card */}
          <motion.div variants={cardVariants} initial="hidden" animate="visible">
            <Card elevation={6} sx={{ borderRadius: 3, mb: 3, bgcolor: 'background.paper', maxHeight: 400, overflow: 'auto' }}>
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <SpeedIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6">Transmission & Propagation</Typography>
                  <Tooltip title={"Transmission: time to put all bits of a packet on the wire. Propagation: time for signal to travel a typical LAN distance (100m). Propagation time is usually very small (<<1ms) on LANs."}><InfoOutlinedIcon sx={{ ml: 1, fontSize: 18, color: 'text.secondary' }} /></Tooltip>
                </Box>
                <Typography variant="body2" color="text.secondary" mb={1}>Key timing metrics for each interface.</Typography>
                <Divider sx={{ mb: 1 }} />
                {(() => {
                  const transmissionToShow = showAllTransmission ? sortedBandwidth : sortedBandwidth.slice(0, 5);
                  return transmissionToShow.length === 0 ? <CircularProgress /> : transmissionToShow.map((iface) => (
                    <Box key={iface.interface} mb={1}>
                      <Typography variant="subtitle2" color="text.secondary">{iface.interface}</Typography>
                      <Typography variant="body2">
                        Transmission Time: <span style={{ color: '#1976d2', fontWeight: 600 }}>{iface.transmission_time ? iface.transmission_time.toFixed(2) : 0} ms</span>
                      </Typography>
                      <Typography variant="body2">
                        Propagation Time: <span style={{ color: '#388e3c', fontWeight: 600 }}>{iface.propagation_time ? iface.propagation_time.toFixed(6) : 0} ms</span>
                      </Typography>
                    </Box>
                  ));
                })()}
                {sortedBandwidth.length > 5 && (
                  <Button size="small" onClick={() => setShowAllTransmission(v => !v)} sx={{ mt: 1 }}>
                    {showAllTransmission ? "Show Less" : `Show More (${sortedBandwidth.length - 5})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Masonry>
          </>
        )}
      </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;
