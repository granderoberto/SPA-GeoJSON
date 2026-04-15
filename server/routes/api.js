const express = require('express');
const router = express.Router();
const { getHealth, testDb } = require('../controllers/healthController');
const {
	getNilList,
	getFontanelleInNil,
	getFontanelleNear,
	getFontanellePerNilStats,
	getNilChoroplethGeoJson,
} = require('../controllers/geoController');

// Rotte di sistema
router.get('/health', getHealth);
router.get('/test-db', testDb);

// Rotte geospaziali minime per NIL -> fontanelle
router.get('/nil', getNilList);
router.get('/fontanelle/in-nil', getFontanelleInNil);
router.get('/fontanelle/near', getFontanelleNear);
router.get('/stats/fontanelle-per-nil', getFontanellePerNilStats);
router.get('/maps/choropleth-nil', getNilChoroplethGeoJson);

// Placeholder per le rotte future
// router.use('/fontanelle', require('./fontanelleRoutes'));
// router.use('/nil', require('./nilRoutes'));

module.exports = router;
