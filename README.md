# PackPal 🧳

Packing lists that know the weather, your bags and what you forgot last time.

**Live:** https://pack-pal-zeta.vercel.app

## What it does

**Make the list**
- Builds a list from the forecast at every stop, the trip type, your activities, the number of days, laundry and who is coming. Every suggestion says why it is there.
- Eight templates, from a city weekend to a first trip with a baby.
- When the dates or the forecast change, it offers only what is new. Items you removed or resized stay that way.

**Pack the bags**
- Splits items over your bags and shows each one's weight against its allowance, with the easiest ways to get under it.
- Flags things in the wrong bag, such as a power bank in the hold or a knife in the cabin, and moves them with one tap.
- "Pack with me" goes through the list one thing at a time, in the order it goes in, and ends with what you still need before you lock the door.
- Luggage tags with a code that shows your contact details, even without a connection.
- "Can I bring it?" looks up the cabin and hold rules for common items.

**Travel and come home**
- Works offline and without an account. Sign in to sync between devices.
- What to wear each day, picked from the clothes on your list and that day's forecast.
- "Coming home" mode checks that everything you took is back in the bag.
- To-dos counted back from departure, with calendar export.
- Route planner with a map, and estimated time, cost and CO₂ for flying, train, bus and driving.
- Share a list as a link (the list is inside the link, nothing is uploaded), or export it as text, CSV or PDF.

**Get better at it**
- After a trip, mark what you never used and what you missed. Things unused twice are left off your next list, and things you forgot are added.
- Insights shows your bag weight over time and what you keep carrying for nothing.

## Run it

You need Node.js 20.19 or newer. The app works on its own; the server is only needed for accounts and sync.

```bash
npm install
npm run dev
```

The app opens at http://localhost:8080. No API keys are needed.

### With the server

Needs MongoDB 4.2 or newer, local or on [Atlas](https://www.mongodb.com/cloud/atlas).

```bash
cd server
npm install
cp .env.example .env   # then fill in MONGO_URI and JWT_SECRET
npm start
```

| Variable | Where | What |
| --- | --- | --- |
| `VITE_API_URL` | `.env` | Address of the server. Default `http://localhost:5000`. |
| `MONGO_URI` | `server/.env` | MongoDB connection string. `MONGODB_URI` also works. |
| `JWT_SECRET` | `server/.env` | Long random string that signs logins. |
| `PORT` | `server/.env` | Default `5000`. |
| `CORS_ORIGINS` | `server/.env` | Extra site addresses that may use the API, separated by commas. |
| `GOOGLE_API_KEY` | `server/.env` | Optional, only for `GET /api/travel-options`. |

Never commit a `.env` file, and never put a secret in a variable that starts with `VITE_`: those are part of the public website.

## Check it

```bash
npm run typecheck
npm run lint
npm test
npm run build
cd server && npm test   # downloads a test MongoDB, or set MONGO_TEST_URI
```

## Deploy

- **App:** any static host. Build with `npm run build`, publish `dist`, set `VITE_API_URL`. `vercel.json` already sends all page addresses to `index.html`; other hosts need the same rule.
- **Server:** any Node.js host. Set the variables above and add your site to `CORS_ORIGINS`. `GET /api/health` reports whether the database is connected.

Deploy the server together with the app. Against an older server, the app keeps trips on the device and does not sync.

## How it is built

```
src/
  lib/          Everything that is not a screen, with tests in __tests__
    packingEngine.ts   the packing rules
    baggage.ts         weights, airline rules, sorting into bags
    tripStore.ts       trips in browser storage, synced when signed in
    weather.ts, geo.ts, transport.ts, share.ts, exporters.ts, insights.ts …
  pages/        One file per screen
  components/   trip/ (the trip screen), home/, layout/, motion/, ui/ (shadcn/ui)
server/
  app.js        Express app; server.js starts it
  routes/       auth, trips, travel options
```

React, TypeScript, Vite, Tailwind CSS, Framer Motion and Leaflet; Express and MongoDB on the server.

Weather and city search come from [Open-Meteo](https://open-meteo.com), maps and landmarks from [OpenStreetMap](https://www.openstreetmap.org/copyright), driving routes from [OSRM](https://project-osrm.org). These free services are meant for small, non-commercial use; check their terms before you grow.

### API

| Route | |
| --- | --- |
| `POST /api/auth/signup`, `POST /api/auth/login` | Returns a token |
| `DELETE /api/auth/user` | Deletes the account and its trips; needs the password |
| `GET /api/trips/user/:id` | Your trips |
| `PUT /api/trips/sync/:clientId` | Create or update a trip; answers 409 with the newer copy if there is one |
| `DELETE /api/trips/:id` | Delete a trip |

## License

MIT
