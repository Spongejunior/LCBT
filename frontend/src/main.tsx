import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import { io } from 'socket.io-client';
import 'leaflet/dist/leaflet.css';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
type Point = { lat: number; lng: number; speedKmh?: number };
type Stop = Point & { id: string; name: string };
type Route = { name: string; coordinates: Point[]; stops: Stop[] };
type Pickup = { pickupPoint: Stop; walkingDistanceKm: number; etaMinutes: number };
type Eta = { remainingKm: number; etaMinutes: number; busDistanceKm: number };
const km = (n?: number) => n == null ? '—' : `${n.toFixed(1)} km`;

async function api(path: string, options?: RequestInit) {
  let response: Response;
  try { response = await fetch(`${API}${path}`, options); } catch { throw new Error('Cannot reach the tracking server. Check that the API is running.'); }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || 'Something went wrong.');
  return body.data;
}

function Map({ route, bus, pickup, employee }: { route: Route | null; bus: Point | null; pickup: Pickup | null; employee: Point | null }) {
  const el = useRef<HTMLDivElement>(null); const map = useRef<L.Map>(); const layers = useRef<L.LayerGroup>();
  useEffect(() => { if (!el.current || map.current) return; const next = L.map(el.current).setView([-13.974, 33.797], 13); map.current = next; L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(next); layers.current = L.layerGroup().addTo(next); }, []);
  useEffect(() => { const layer = layers.current; if (!layer) return; layer.clearLayers(); if (route) { L.polyline(route.coordinates.map(p => [p.lat, p.lng] as L.LatLngExpression), { color: '#155e75', weight: 5 }).addTo(layer); route.stops.forEach(s => L.circleMarker([s.lat, s.lng], { radius: 7, color: '#f59e0b', fillOpacity: 1 }).bindPopup(s.name).addTo(layer)); } if (bus) L.marker([bus.lat, bus.lng], { icon: L.divIcon({ className: 'bus-pin', html: '🚌', iconSize: [34, 34] }) }).bindPopup('Company bus').addTo(layer); if (employee) L.circleMarker([employee.lat, employee.lng], { radius: 8, color: '#2563eb', fillOpacity: 1 }).bindPopup('You').addTo(layer); if (pickup) L.marker([pickup.pickupPoint.lat, pickup.pickupPoint.lng]).bindPopup(`Recommended: ${pickup.pickupPoint.name}`).addTo(layer); }, [route, bus, pickup, employee]);
  return <div ref={el} className="map" aria-label="Live bus route map" />;
}

function DriverPanel({ onBusLocation }: { onBusLocation: (point: Point) => void }) {
  const [pin, setPin] = useState(''); const [isTracking, setIsTracking] = useState(false); const [isStarting, setIsStarting] = useState(false); const [isEnding, setIsEnding] = useState(false); const [notice, setNotice] = useState('Ready to start your trip.');
  const location = useRef<Point | null>(null); const watchId = useRef<number | null>(null); const timer = useRef<number | null>(null);
  const headers = () => ({ 'Content-Type': 'application/json', 'x-driver-pin': pin });
  const sendLocation = async () => { if (!location.current) return; try { await api('/location/update', { method: 'POST', headers: headers(), body: JSON.stringify(location.current) }); onBusLocation(location.current); setNotice('Location shared with employees.'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not share location.'); } };
  const stopDeviceTracking = () => { if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current); if (timer.current !== null) window.clearInterval(timer.current); watchId.current = null; timer.current = null; };
  const start = async () => { if (!pin) return setNotice('Enter your driver PIN first.'); if (!navigator.geolocation) return setNotice('GPS is not supported on this device.'); setIsStarting(true); try { await api('/trips/start', { method: 'POST', headers: headers(), body: JSON.stringify({ driverId: 'driver' }) }); const receivePosition = (position: GeolocationPosition) => { location.current = { lat: position.coords.latitude, lng: position.coords.longitude, speedKmh: Math.max(0, (position.coords.speed || 0) * 3.6) }; onBusLocation(location.current); void sendLocation(); }; watchId.current = navigator.geolocation.watchPosition(receivePosition, () => setNotice('Location permission is required to share the trip.'), { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }); timer.current = window.setInterval(() => void sendLocation(), 8000); setIsTracking(true); setNotice('Trip started. Waiting for your GPS signal…'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not start the trip.'); } finally { setIsStarting(false); } };
  const end = async () => { setIsEnding(true); try { await api('/trips/end', { method: 'POST', headers: headers() }); stopDeviceTracking(); setIsTracking(false); setNotice('Trip ended. Location sharing has stopped.'); } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not end the trip.'); } finally { setIsEnding(false); } };
  useEffect(() => () => stopDeviceTracking(), []);
  return <aside className="driver-panel"><p className="eyebrow">DRIVER MODE</p><h2>{isTracking ? 'Trip in progress' : 'Start your trip'}</h2><p className="status">{notice}</p><label>Driver PIN<input type="password" value={pin} disabled={isTracking || isStarting} onChange={e => setPin(e.target.value)} placeholder="Enter secure PIN" /></label><div className="driver-actions">{isTracking ? <button className="end" disabled={isEnding} onClick={end}>{isEnding ? 'Ending trip…' : 'End Trip'}</button> : <button disabled={isStarting} onClick={start}>{isStarting ? 'Starting trip…' : 'Start Trip'}</button>}</div><p className="hint">Once started, your phone sends real GPS updates immediately and every 8 seconds. Keep this page open and allow location access.</p></aside>;
}

function EmployeePanel({ eta, pickup, message, refresh }: { eta: Eta | null; pickup: Pickup | null; message: string; refresh: () => void }) { return <aside><p className="status">{message}</p><div className="metrics"><article><span>BUS DISTANCE</span><strong>{km(eta?.busDistanceKm)}</strong></article><article><span>ESTIMATED ARRIVAL</span><strong>{eta ? `${eta.etaMinutes} min` : '—'}</strong></article></div><div className="pickup"><span className="eyebrow">BEST PICKUP POINT</span><h2>{pickup?.pickupPoint.name || 'Waiting for location'}</h2><p>Walk {km(pickup?.walkingDistanceKm)} · Bus arrives in {pickup ? `${pickup.etaMinutes} min` : '—'}</p></div><button onClick={refresh}>Refresh live status</button><p className="hint">You’ll be notified when the bus is 5 minutes or 1 km away, and if it passes your pickup point.</p></aside>; }

function App() {
  const [mode, setMode] = useState<'employee' | 'driver'>('employee'); const [route, setRoute] = useState<Route | null>(null); const [bus, setBus] = useState<Point | null>(null); const [employee, setEmployee] = useState<Point | null>(null); const [eta, setEta] = useState<Eta | null>(null); const [pickup, setPickup] = useState<Pickup | null>(null); const [message, setMessage] = useState('Finding your location…'); const employeeRef = useRef<Point | null>(null);
  const update = async (point?: Point) => { const current = point || employeeRef.current; try { if (current) { employeeRef.current = current; setEmployee(current); } const location = await api('/bus/location'); setBus(location); if (current) { const [etaData, pickupData] = await Promise.all([api(`/eta?lat=${current.lat}&lng=${current.lng}`), api(`/recommended-pickup?lat=${current.lat}&lng=${current.lng}`)]); setEta(etaData); setPickup(pickupData); } setMessage(location ? 'Live trip in progress' : 'No bus trip is active right now'); } catch { setMessage('Unable to refresh live tracking.'); } };
  useEffect(() => { api('/route').then(setRoute).catch(() => setMessage('Unable to reach the tracking server.')); void update(); navigator.geolocation?.getCurrentPosition(pos => void update({ lat: pos.coords.latitude, lng: pos.coords.longitude }), () => setMessage('Location access is off. You can still see the live bus.')); const socket = io(new URL(API).origin); socket.on('bus:location', () => { void update(); }); socket.on('trip:ended', () => { setBus(null); setMessage('The trip has ended.'); }); return () => { socket.disconnect(); }; }, []);
  return <main><header><div><p className="eyebrow">LCBT · LIVE TRACKING</p><h1>{mode === 'driver' ? 'Drive with confidence.' : 'Your ride, right on time.'}</h1><p className="sub">{mode === 'driver' ? 'Start once, and employees can follow the bus automatically.' : 'See the bus, know its arrival time, and head to the right pickup point.'}</p></div><span className={bus ? 'live' : 'offline'}>{bus ? '● LIVE' : '○ OFFLINE'}</span></header><nav className="mode-toggle"><button className={mode === 'employee' ? 'selected' : ''} onClick={() => setMode('employee')}>Employee view</button><button className={mode === 'driver' ? 'selected' : ''} onClick={() => setMode('driver')}>Driver mode</button></nav><section className="layout"><Map route={route} bus={bus} pickup={mode === 'employee' ? pickup : null} employee={mode === 'employee' ? employee : null} />{mode === 'driver' ? <DriverPanel onBusLocation={setBus} /> : <EmployeePanel eta={eta} pickup={pickup} message={message} refresh={() => void update()} />}</section></main>;
}
createRoot(document.getElementById('root')!).render(<App />);
