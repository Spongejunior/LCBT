# Company Bus Tracker - Backend

## Overview
Live tracking API for the Company Bus Tracker application, built with Node.js, Express, Socket.IO, and ready to connect to PostgreSQL/PostGIS.

## Live tracking setup

Set `DRIVER_PIN` in `.env` before starting. Driver requests must provide it in the `x-driver-pin` header. The MVP keeps active trip state in memory; persist the `route`, stops, trips, and GPS fixes in PostgreSQL/PostGIS before deploying more than one server instance.

Endpoints: `POST /api/trips/start`, `POST /api/trips/end`, `POST /api/location/update`, `GET /api/trip/active`, `GET /api/bus/location`, `GET /api/route`, `GET /api/eta?lat=&lng=`, and `GET /api/recommended-pickup?lat=&lng=`.

## Technology Stack
- Node.js
- Express.js
- Firebase Admin SDK
- Firestore Database

## Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Firebase project with Admin SDK credentials

## Installation

1. Install dependencies:
```bash
npm install
