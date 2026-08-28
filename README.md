# AgriRoute

Harvest crew ↔ truck rendezvous. Create a yellable harvest-day code, share live GPS, set a labeled loading gate, mark **Bin Ready**, and get the truck to the right place with ETA/route.

## Stack

- **Client:** React 17, Tailwind, Leaflet, Socket.io client, Fraunces + IBM Plex
- **Server:** Express, Socket.io, MongoDB (Mongoose), JWT auth
- **Optional:** OpenRouteService API for driving route / ETA

## Prerequisites

- Node.js 14+
- MongoDB running locally (or a connection string)
- Optional: [OpenRouteService](https://openrouteservice.org/) API key

## Setup

### 1. Server

```bash
cd server
cp .env.example .env
npm install
npm start
```

Edit `.env`:

```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/agriroute
JWT_SECRET=your-long-secret
ORS_API_KEY=
CLIENT_ORIGIN=http://localhost:3000
```

Server: `http://localhost:4000`

API smoke test (in-memory Mongo, no local mongod required):

```bash
npm run smoke
```

> Production/dev server still needs a real `MONGO_URI` (local MongoDB or Atlas).

### 2. Client

```bash
cd client
npm install
npm start
```

Client: `http://localhost:3000` (Windows-friendly scripts via `cross-env`)

## How to use

1. Register with a default role (farm lead / picker / loader / truck). Trucks can add a label + phone.
2. Create a harvest day (name + crop label) or join with a yellable code like `MANGO-7K2`.
3. Farm lead or loader: **Use my location as gate** (optional label).
4. Picker / loader / farm lead: **Bin Ready** (+ light / half / full hint).
5. Truck: hears a buzz, sees wait clock + route to gate; taps **I'm at the gate** when there.

## Project layout

```
AgriRoute/
  server/
    config/db.js
    middleware/auth.js
    models/User.js
    models/HarvestDay.js
    controllers/
    routes/
    sockets/harvestSocket.js
    sockets/harvestRoomStore.js
    utils/harvestCode.js
    utils/harvestStatus.js
    server.js

  client/src/
    pages/          Landing, Login, Register, JoinHarvest, HarvestMap
    components/harvest/
    components/map/
    context/AuthContext.jsx
    hooks/          useWakeLock, useThrottledGeolocation
    api/http.js
    socket.js
```

## API (summary)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/auth/register` | no | Create account |
| POST | `/api/auth/login` | no | Login → JWT |
| GET | `/api/auth/me` | yes | Current user |
| POST | `/api/harvest-days` | yes | Create day → code |
| GET | `/api/harvest-days/:code` | yes | Day metadata |
| POST | `/api/locations/route` | yes | ORS route GeoJSON |

Socket (JWT in `handshake.auth.token`): `join-harvest`, `location-update`, `set-loading-gate`, `bin-ready`, `clear-bin-ready`, `truck-arrived` → `harvest-state`.

## Design

**Late Harvest Dispatch** — packhouse clipboard personality: Fraunces wordmark, IBM Plex UI/mono codes, mustard CTA, olive chrome, satellite map.
