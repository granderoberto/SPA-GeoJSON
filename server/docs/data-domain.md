# Dominio dati geospaziale

Questo progetto usa documenti in formato GeoJSON Feature.

## Collection fontanelle

Nota: nel database corrente la collection reale e popolata e `vedovelle`.

Campi top-level:
- `type` (Feature)
- `id` (id feature)
- `geometry` (Point)
- `properties` (attributi dominio)

Campi principali in `properties`:
- `objectID`
- `CAP`
- `MUNICIPIO`
- `ID_NIL`
- `NIL`
- `LONG_X_4326`
- `LAT_Y_4326`
- `Location`

## Collection nil

Campi top-level:
- `type` (Feature)
- `id` (id feature)
- `geometry` (Polygon/MultiPolygon)
- `properties` (attributi dominio)

Campi principali in `properties`:
- `OBJECTID`
- `ID_NIL`
- `NIL`
- `Valido_dal`
- `Valido_al`
- `Fonte`
- `Shape_Length`
- `Shape_Area`

## Campo geometrico per query geospaziali

- Campo usato: `geometry`
- Indice geospaziale previsto: `2dsphere` su `geometry`

## Compatibilita con codice esistente

Nei model Mongoose sono presenti alias virtuali legacy (es. `ID_NIL`, `NIL`, ecc.)
che mappano su `properties.*`, per mantenere compatibilita con codice che legge i
campi in forma piatta.