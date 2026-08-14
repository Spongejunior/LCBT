const toRadians = value => value * Math.PI / 180;
const distanceKm = (a, b) => {
  const radius = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

// Replace these seed coordinates with a PostGIS-backed company route in production.
const route = {
  id: 'lilongwe-area-47',
  name: 'Area 47 Morning Route',
  coordinates: [
    { lat: -13.9626, lng: 33.7741 }, { lat: -13.9669, lng: 33.7834 },
    { lat: -13.9704, lng: 33.7925 }, { lat: -13.9786, lng: 33.8049 },
    { lat: -13.9878, lng: 33.8136 }
  ],
  stops: [
    { id: 'capital-hotel', name: 'Capital Hotel', lat: -13.9669, lng: 33.7834 },
    { id: 'area-47-junction', name: 'Area 47 Junction', lat: -13.9786, lng: 33.8049 },
    { id: 'office', name: 'Company Office', lat: -13.9878, lng: 33.8136 }
  ]
};

let activeTrip = null;
const routeProgress = point => {
  let best = { progress: 0, distance: Infinity };
  let progress = 0;
  for (let i = 0; i < route.coordinates.length; i += 1) {
    const d = distanceKm(point, route.coordinates[i]);
    if (d < best.distance) best = { progress, distance: d };
    if (i < route.coordinates.length - 1) progress += distanceKm(route.coordinates[i], route.coordinates[i + 1]);
  }
  return best.progress;
};
const totalRouteKm = () => route.coordinates.slice(0, -1).reduce((sum, point, index) => sum + distanceKm(point, route.coordinates[index + 1]), 0);

function startTrip(driverId) {
  activeTrip = { id: `trip_${Date.now()}`, driverId, startedAt: new Date().toISOString(), status: 'active', location: null, speedKmh: 25 };
  return activeTrip;
}
function endTrip() { if (!activeTrip) return null; activeTrip = { ...activeTrip, status: 'ended', endedAt: new Date().toISOString() }; const ended = activeTrip; activeTrip = null; return ended; }
function updateLocation(location) { if (!activeTrip) return null; activeTrip.location = { ...location, updatedAt: new Date().toISOString() }; if (location.speedKmh > 2) activeTrip.speedKmh = location.speedKmh; return activeTrip; }
function getActiveTrip() { return activeTrip; }
function getRoute() { return route; }
function getEta(employeeLocation) {
  if (!activeTrip?.location) return null;
  const busProgress = routeProgress(activeTrip.location);
  const employeeProgress = employeeLocation ? routeProgress(employeeLocation) : totalRouteKm();
  const remainingKm = Math.max(0, employeeProgress - busProgress);
  const speed = Math.max(activeTrip.speedKmh || 25, 10);
  return { remainingKm: Number(remainingKm.toFixed(2)), etaMinutes: Math.max(1, Math.round(remainingKm / speed * 60)), busDistanceKm: employeeLocation ? Number(distanceKm(activeTrip.location, employeeLocation).toFixed(2)) : undefined };
}
function recommendedPickup(employeeLocation) {
  if (!activeTrip?.location || !employeeLocation) return null;
  const busProgress = routeProgress(activeTrip.location);
  const candidates = route.stops.filter(stop => routeProgress(stop) >= busProgress - 0.05);
  const choices = candidates.length ? candidates : [route.stops[route.stops.length - 1]];
  const stop = choices.reduce((closest, candidate) => distanceKm(employeeLocation, candidate) < distanceKm(employeeLocation, closest) ? candidate : closest);
  const eta = getEta(stop);
  return { pickupPoint: stop, walkingDistanceKm: Number(distanceKm(employeeLocation, stop).toFixed(2)), etaMinutes: eta.etaMinutes };
}
module.exports = { startTrip, endTrip, updateLocation, getActiveTrip, getRoute, getEta, recommendedPickup };
