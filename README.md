# Trans Italia Route

Interactive map for a Trans Italia cycling route. The route follows EV5 to Rome, then EV7 southward, and displays the GPX track, elevation profile, Italian regions, rivers, places, tourism POIs, and generated stage information.

## Requirements

- macOS
- Node.js

There are no npm dependencies to install.

## Run On Mac

From this directory:

```bash
./run-mac.sh
```

The script starts a local server and opens:

```text
http://127.0.0.1:5173
```

Press `Ctrl+C` in the terminal window to stop the server.

If port `5173` is busy, run it with another port:

```bash
PORT=5174 ./run-mac.sh
```

## Run Manually

```bash
npm run dev
```

Then open `http://127.0.0.1:5173`.

## Rebuild Route Data

If you change the GPX source files in `data/source`, regenerate the combined route:

```bash
npm run prepare-route
```

This writes `public/routes/trans-italia.gpx`.

## Project Structure

- `index.html` - main app and route rendering logic
- `src/styles.css` - app styling
- `src/data/route-meta.json` - route metadata
- `public/routes/trans-italia.gpx` - generated combined GPX route
- `public/data` - prepared places and tourism POI data
- `public/geo` - map overlay GeoJSON files
- `data/source` - source GPX and place data
- `scripts` - local server and data preparation scripts
