# Fontanelle Milano

Applicazione web geospaziale per esplorare le fontanelle (vedovelle) del Comune di Milano e analizzarle rispetto ai NIL (Nuclei di Identita Locale).

## Stack tecnologico

| Layer | Tecnologia |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | MongoDB Atlas |
| Mappe | Leaflet |

## Funzionalita principali

- Dashboard iniziale con KPI e anteprima mappa
- Ricerca fontanelle per NIL (con evidenza del confine in mappa)
- Ricerca su mappa da punto manuale/geolocalizzazione/marker trascinabile
- Raggio configurabile (preset) e elenco risultati con distanza
- Indicazioni stradali on-demand verso una fontanella selezionata
- Statistiche fontanelle per NIL
- Vista choropleth NIL

## Struttura progetto

```
GeoSPA/
├── client/                 # Frontend React (Vite)
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   └── pages/
│   ├── package.json
│   └── vite.config.js
├── server/                 # Backend Express + MongoDB
│   ├── config/
│   ├── controllers/
│   ├── docs/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── package.json
│   └── server.js
├── data/                   # GeoJSON di riferimento
├── .env.example
└── README.md
```

## Prerequisiti

- Node.js >= 18
- Database MongoDB Atlas `dbSpaziali` gia popolato

## Installazione

```bash
# backend
cd server
npm install

# frontend
cd ../client
npm install
```

## Configurazione ambiente

Dal root del progetto:

```bash
cp .env.example server/.env
```

Configura `server/.env`:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/
PORT=5001
FONTANELLE_COLLECTION=vedovelle
```

## Avvio in locale

Backend (porta 5001):

```bash
cd server
npm run dev
```

Frontend (porta 3000):

```bash
cd client
npm run dev
```

Apri: http://localhost:3000

## Route frontend

- `/` dashboard
- `/nil-map` fontanelle per NIL
- `/nil-stats` tabella fontanelle per NIL
- `/nil-choropleth` mappa choropleth NIL
- `/nearby-map` ricerca su mappa (punto, raggio, geolocalizzazione, percorso)

## Endpoint API (base path `/api`)

| Metodo | Path | Descrizione |
|---|---|---|
| GET | `/health` | Stato backend |
| GET | `/test-db` | Test connessione DB |
| GET | `/nil` | Lista NIL |
| GET | `/fontanelle/in-nil?nilName=DUOMO` | Fontanelle nel poligono NIL |
| GET | `/fontanelle/in-nil?nilDocId=<id>` | Fontanelle nel poligono NIL |
| GET | `/fontanelle/near?lat=45.4642&lng=9.19&maxDistance=500` | Fontanelle entro raggio |
| GET | `/stats/fontanelle-per-nil` | Conteggio fontanelle per NIL |
| GET | `/maps/choropleth-nil` | GeoJSON NIL con conteggi |

## Note geospaziali

- Coordinate in formato GeoJSON `[lng, lat]`
- Campo geometrico usato: `geometry`
- Query NIL -> fontanelle: `$geoWithin` su poligono
- Query vicino a un punto: `$geoNear` con `maxDistance`

## Dati

I GeoJSON in `data/` sono file di riferimento. Le query usano i dati presenti in MongoDB Atlas.
