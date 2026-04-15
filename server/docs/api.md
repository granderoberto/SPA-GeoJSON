# Backend API - Fontanelle Milano

Base path: `/api`

## Stato sistema

### `GET /health`
Verifica che il backend sia operativo.

Risposta esempio:
```json
{
  "status": "ok",
  "message": "Fontanelle Milano API è operativa",
  "timestamp": "2026-04-08T08:00:00.000Z"
}
```

### `GET /test-db`
Verifica connessione al database.

## NIL e relazione spaziale NIL -> fontanelle

### `GET /nil`
Lista NIL per dropdown.

Risposta esempio:
```json
{
  "status": "ok",
  "count": 88,
  "data": [
    {
      "nil_doc_id": "69d5fba1ebe441ce84f5cd90",
      "id_nil": 1,
      "nil": "DUOMO"
    }
  ]
}
```

### `GET /fontanelle/in-nil?nilName=DUOMO`
### `GET /fontanelle/in-nil?nilDocId=<id>`
Restituisce le fontanelle contenute nel poligono del NIL selezionato.

Note:
- ricerca determinata via geometria NIL (`$geoWithin`)
- non usa come criterio principale join logici su `properties.ID_NIL`

## Ricerca per distanza

### `GET /fontanelle/near?lat=45.4642&lng=9.19&maxDistance=500`
Ricerca fontanelle entro una distanza (metri) dal punto `[lng, lat]`.

Parametri:
- `lat` obbligatorio, numerico, range `[-90, 90]`
- `lng` obbligatorio, numerico, range `[-180, 180]`
- `maxDistance` opzionale, default `500`, numerico positivo

Risposta esempio:
```json
{
  "status": "ok",
  "count": 4,
  "center": { "lat": 45.4642, "lng": 9.19 },
  "maxDistance": 500,
  "data": [
    {
      "_id": "69d5fb7cebe441ce84f5cadf",
      "geometry": { "type": "Point", "coordinates": [9.1924, 45.4645] },
      "distanceMeters": 192.4,
      "properties": {
        "objectID": "382",
        "CAP": "20123",
        "MUNICIPIO": "1",
        "ID_NIL": "1",
        "NIL": "DUOMO",
        "Location": "(45.464582826769345, 9.192403723103537)"
      }
    }
  ]
}
```

## Statistiche

### `GET /stats/fontanelle-per-nil`
Conteggio fontanelle per NIL con logica spaziale NIL -> fontanelle.

Ordinamento:
- `numero_fontanelle` decrescente
- a parità, `nil` alfabetico

## GeoJSON per choropleth

### `GET /maps/choropleth-nil`
Restituisce un GeoJSON `FeatureCollection` dei NIL arricchito con `numero_fontanelle`.

Risposta esempio:
```json
{
  "status": "ok",
  "type": "FeatureCollection",
  "count": 88,
  "features": [
    {
      "type": "Feature",
      "geometry": { "type": "Polygon", "coordinates": [] },
      "properties": {
        "nil_doc_id": "69d5fba1ebe441ce84f5cd84",
        "id_nil": 48,
        "nil": "RONCHETTO SUL NAVIGLIO - Q.RE LODOVICO IL MORO",
        "numero_fontanelle": 8
      }
    }
  ]
}
```

## Note tecniche geospaziali

- Coordinate GeoJSON usate in formato `[lng, lat]`
- Campo geometrico usato: `geometry`
- Indice geospaziale richiesto: `2dsphere` su `geometry`
- Il backend verifica la presenza dell'indice e lo crea se assente prima delle query spaziali