const express = require('express');
const trip = require('../services/tripService');
const router = express.Router();
const pinIsValid = req => process.env.DRIVER_PIN && req.get('x-driver-pin') === process.env.DRIVER_PIN;
const validPoint = value => value && Number.isFinite(value.lat) && Number.isFinite(value.lng) && Math.abs(value.lat) <= 90 && Math.abs(value.lng) <= 180;
const driverOnly = (req, res, next) => pinIsValid(req) ? next() : res.status(401).json({ success: false, message: 'A valid driver PIN is required.' });

router.post('/trips/start', driverOnly, (req, res) => res.status(201).json({ success: true, data: trip.startTrip(req.body.driverId || 'driver') }));
router.post('/trips/end', driverOnly, (req, res) => { const ended = trip.endTrip(); if (!ended) return res.status(404).json({ success: false, message: 'No active trip.' }); req.app.get('io').emit('trip:ended', ended); res.json({ success: true, data: ended }); });
router.post('/location/update', driverOnly, (req, res) => { const { lat, lng, speedKmh } = req.body; if (!validPoint({ lat, lng }) || (speedKmh !== undefined && (!Number.isFinite(speedKmh) || speedKmh < 0 || speedKmh > 160))) return res.status(400).json({ success: false, message: 'Valid latitude, longitude, and optional speedKmh are required.' }); const active = trip.updateLocation({ lat, lng, speedKmh }); if (!active) return res.status(409).json({ success: false, message: 'Start a trip before sharing location.' }); req.app.get('io').emit('bus:location', active.location); res.json({ success: true, data: active.location }); });
router.get('/trip/active', (req, res) => res.json({ success: true, data: trip.getActiveTrip() }));
router.get('/bus/location', (req, res) => res.json({ success: true, data: trip.getActiveTrip()?.location || null }));
router.get('/route', (req, res) => res.json({ success: true, data: trip.getRoute() }));
router.get('/eta', (req, res) => { const point = { lat: Number(req.query.lat), lng: Number(req.query.lng) }; if (!validPoint(point)) return res.status(400).json({ success: false, message: 'lat and lng query parameters are required.' }); res.json({ success: true, data: trip.getEta(point) }); });
router.get('/recommended-pickup', (req, res) => { const point = { lat: Number(req.query.lat), lng: Number(req.query.lng) }; if (!validPoint(point)) return res.status(400).json({ success: false, message: 'lat and lng query parameters are required.' }); res.json({ success: true, data: trip.recommendedPickup(point) }); });
module.exports = router;
