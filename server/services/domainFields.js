const DOMAIN_FIELDS = {
  fontanelle: {
    collection: process.env.FONTANELLE_COLLECTION || 'vedovelle',
    geoField: 'geometry',
    topLevel: ['type', 'id', 'geometry', 'properties'],
    properties: [
      'objectID',
      'CAP',
      'MUNICIPIO',
      'ID_NIL',
      'NIL',
      'LONG_X_4326',
      'LAT_Y_4326',
      'Location',
    ],
  },
  nil: {
    collection: 'nil',
    geoField: 'geometry',
    topLevel: ['type', 'id', 'geometry', 'properties'],
    properties: [
      'OBJECTID',
      'ID_NIL',
      'NIL',
      'Valido_dal',
      'Valido_al',
      'Fonte',
      'Shape_Length',
      'Shape_Area',
    ],
  },
};

module.exports = { DOMAIN_FIELDS };