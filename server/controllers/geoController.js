const mongoose = require('mongoose');
const Nil = require('../models/Nil');
const Fontanella = require('../models/Fontanella');
const { sendSuccess, sendError } = require('../services/httpResponse');
const { validateNearQuery } = require('../services/geoValidation');

let isFontanelleGeoIndexReady = false;

const ensureFontanelleGeoIndex = async () => {
  if (isFontanelleGeoIndexReady) return;

  // Legge gli indici correnti per evitare createIndex ripetuti ad ogni richiesta.
  const indexes = await Fontanella.collection.indexes();
  const hasGeometry2dSphere = indexes.some(
    (index) => index.key && index.key.geometry === '2dsphere'
  );

  // L'indice 2dsphere e richiesto da $geoWithin/$geoNear sul campo geometry.
  if (!hasGeometry2dSphere) {
    await Fontanella.collection.createIndex({ geometry: '2dsphere' });
  }

  isFontanelleGeoIndexReady = true;
};

const buildNilFontanelleCounts = async () => {
  await ensureFontanelleGeoIndex();

  // Carica i NIL con i soli campi necessari per ridurre payload e memoria.
  const nilDocs = await Nil.find(
    {},
    {
      _id: 1,
      type: 1,
      geometry: 1,
      'properties.ID_NIL': 1,
      'properties.NIL': 1,
    }
  ).lean();

  return Promise.all(
    nilDocs.map(async (nilDoc) => {
      const geometry = nilDoc.geometry;

      const hasValidGeometry = geometry && geometry.type && geometry.coordinates;

      // Conta le fontanelle contenute nel poligono NIL (join spaziale implicito).
      const numeroFontanelle = hasValidGeometry
        ? await Fontanella.countDocuments({
            geometry: {
              $geoWithin: {
                $geometry: geometry,
              },
            },
          })
        : 0;

      return {
        nil_doc_id: String(nilDoc._id),
        id_nil: nilDoc.properties?.ID_NIL ?? null,
        nil: nilDoc.properties?.NIL ?? null,
        numero_fontanelle: numeroFontanelle,
        type: nilDoc.type || 'Feature',
        geometry: nilDoc.geometry || null,
      };
    })
  );
};

const getNilList = async (req, res) => {
  try {
    // Query anagrafica NIL per popolare select/autocomplete in frontend.
    const nilList = await Nil.find(
      {
        'properties.NIL': { $exists: true, $ne: null },
      },
      {
        _id: 1,
        'properties.ID_NIL': 1,
        'properties.NIL': 1,
      }
    )
      .sort({ 'properties.NIL': 1 })
      .lean();

    const data = nilList.map((item) => ({
      nil_doc_id: String(item._id),
      id_nil: item.properties?.ID_NIL ?? null,
      nil: item.properties?.NIL ?? null,
    }));

    return sendSuccess(res, {
      count: data.length,
      data,
    });
  } catch (err) {
    return sendError(res, 'Errore durante il recupero della lista NIL', 500, {
      error: err.message,
    });
  }
};

const findNilDocument = async ({ nilName, nilDocId }) => {
  if (nilDocId) {
    if (!mongoose.Types.ObjectId.isValid(nilDocId)) {
      const error = new Error('Parametro nilDocId non valido');
      error.status = 400;
      throw error;
    }

    // Ricerca diretta per _id (caso select NIL).
    return Nil.findById(nilDocId).lean();
  }

  // Ricerca case-insensitive per nome NIL (caso input libero).
  return Nil.findOne({
    'properties.NIL': { $regex: `^${nilName.trim()}$`, $options: 'i' },
  }).lean();
};

const getFontanelleInNil = async (req, res) => {
  try {
    const nilName = req.query.nilName;
    const nilDocId = req.query.nilDocId;

    if (!nilName && !nilDocId) {
      return sendError(res, 'Specifica almeno uno tra nilName e nilDocId', 400);
    }

    const nilDoc = await findNilDocument({ nilName, nilDocId });

    if (!nilDoc) {
      return sendError(res, 'NIL non trovato', 404);
    }

    if (!nilDoc.geometry || !nilDoc.geometry.type || !nilDoc.geometry.coordinates) {
      return sendError(res, 'Geometria NIL non valida o assente', 422);
    }

    await ensureFontanelleGeoIndex();

    // Estrae i punti fontanella contenuti nel poligono NIL selezionato.
    const fontanelle = await Fontanella.find(
      {
        geometry: {
          $geoWithin: {
            $geometry: nilDoc.geometry,
          },
        },
      },
      {
        _id: 1,
        geometry: 1,
        properties: 1,
      }
    ).lean();

    return sendSuccess(res, {
      nil: {
        nil_doc_id: String(nilDoc._id),
        id_nil: nilDoc.properties?.ID_NIL ?? null,
        nil: nilDoc.properties?.NIL ?? null,
        geometry: nilDoc.geometry || null,
      },
      count: fontanelle.length,
      data: fontanelle,
      relation: 'spatial',
      relationDescription:
        'Le fontanelle sono selezionate con query geospaziale su geometry del NIL ($geoWithin).',
    });
  } catch (err) {
    const statusCode = err.status || 500;
    const message =
      statusCode === 500
        ? 'Errore durante la ricerca geospaziale delle fontanelle nel NIL'
        : err.message;
    return sendError(res, message, statusCode, statusCode === 500 ? { error: err.message } : undefined);
  }
};

const getFontanelleNear = async (req, res) => {
  try {
    const validation = validateNearQuery(req.query);
    if (!validation.ok) {
      return sendError(res, validation.message, validation.statusCode);
    }

    const { lat, lng, maxDistance } = validation.values;

    await ensureFontanelleGeoIndex();

    // Pipeline geospaziale: distanza dal punto + shape risposta + ordinamento per vicinanza.
    const data = await Fontanella.aggregate([
      {
        // Trova i documenti entro maxDistance e calcola distanceMeters.
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          key: 'geometry',
          distanceField: 'distanceMeters',
          maxDistance,
          spherical: true,
        },
      },
      {
        // Espone solo i campi utili al frontend.
        $project: {
          _id: 1,
          geometry: 1,
          distanceMeters: 1,
          properties: {
            objectID: '$properties.objectID',
            CAP: '$properties.CAP',
            MUNICIPIO: '$properties.MUNICIPIO',
            ID_NIL: '$properties.ID_NIL',
            NIL: '$properties.NIL',
            Location: '$properties.Location',
          },
        },
      },
      {
        // Ordinamento crescente per distanza dal punto richiesto.
        $sort: {
          distanceMeters: 1,
        },
      },
    ]);

    return sendSuccess(res, {
      count: data.length,
      center: { lat, lng },
      maxDistance,
      data,
    });
  } catch (err) {
    return sendError(res, 'Errore durante la ricerca delle fontanelle vicine', 500, {
      error: err.message,
    });
  }
};

const getFontanellePerNilStats = async (req, res) => {
  try {
    const rawData = await buildNilFontanelleCounts();

    const data = rawData.map(({ type, geometry, ...item }) => item);

    data.sort((a, b) => {
      if (b.numero_fontanelle !== a.numero_fontanelle) {
        return b.numero_fontanelle - a.numero_fontanelle;
      }

      return String(a.nil || '').localeCompare(String(b.nil || ''), 'it', {
        sensitivity: 'base',
      });
    });

    return sendSuccess(res, {
      count: data.length,
      data,
    });
  } catch (err) {
    return sendError(res, 'Errore durante il calcolo delle fontanelle per NIL', 500, {
      error: err.message,
    });
  }
};

const getNilChoroplethGeoJson = async (req, res) => {
  try {
    const rawData = await buildNilFontanelleCounts();

    const features = rawData.map((item) => ({
      type: item.type || 'Feature',
      geometry: item.geometry,
      properties: {
        nil_doc_id: item.nil_doc_id,
        id_nil: item.id_nil,
        nil: item.nil,
        numero_fontanelle: item.numero_fontanelle,
      },
    }));

    return sendSuccess(res, {
      type: 'FeatureCollection',
      count: features.length,
      features,
    });
  } catch (err) {
    return sendError(res, 'Errore durante la generazione GeoJSON per choropleth NIL', 500, {
      error: err.message,
    });
  }
};

module.exports = {
  getNilList,
  getFontanelleInNil,
  getFontanelleNear,
  getFontanellePerNilStats,
  getNilChoroplethGeoJson,
};