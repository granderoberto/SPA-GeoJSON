const mongoose = require('mongoose');
const { sendSuccess, sendError } = require('../services/httpResponse');

// GET /api/health
const getHealth = (req, res) => {
  sendSuccess(res, {
    message: 'Fontanelle Milano API è operativa',
    timestamp: new Date().toISOString(),
  });
};

// GET /api/test-db
const testDb = async (req, res) => {
  try {
    const state = mongoose.connection.readyState;
    // 0 = disconnesso, 1 = connesso, 2 = connessione in corso, 3 = disconnessione in corso
    if (state !== 1) {
      return sendError(res, 'Database non connesso', 503, {
        readyState: state,
      });
    }

    const dbName = mongoose.connection.db.databaseName;
    const collections = await mongoose.connection.db
      .listCollections()
      .toArray();
    const collectionNames = collections.map((c) => c.name);

    sendSuccess(res, {
      message: 'Connessione a MongoDB Atlas riuscita',
      database: dbName,
      collections: collectionNames,
    });
  } catch (err) {
    sendError(res, 'Errore durante il test del database', 500, { error: err.message });
  }
};

module.exports = { getHealth, testDb };
