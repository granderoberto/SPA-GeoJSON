const mongoose = require('mongoose');

const FontanellaPropertiesSchema = new mongoose.Schema(
  {
    objectID: { type: String },
    CAP: { type: String },
    MUNICIPIO: { type: String },
    ID_NIL: { type: String },
    NIL: { type: String },
    LONG_X_4326: { type: Number },
    LAT_Y_4326: { type: Number },
    Location: { type: String },
  },
  { _id: false }
);

// Il DB reale usa documenti GeoJSON Feature con attributi in properties.
const FontanellaSchema = new mongoose.Schema(
  {
    type: { type: String, default: 'Feature' },
    id: { type: mongoose.Schema.Types.Mixed },
    geometry: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] }, // [longitude, latitude]
    },
    properties: FontanellaPropertiesSchema,
  },
  {
    collection: process.env.FONTANELLE_COLLECTION || 'vedovelle',
    strict: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

FontanellaSchema.index({ geometry: '2dsphere' });

// Alias legacy per evitare rotture con codice esistente.
FontanellaSchema.virtual('objectID').get(function objectID() {
  return this.properties?.objectID;
});
FontanellaSchema.virtual('CAP').get(function CAP() {
  return this.properties?.CAP;
});
FontanellaSchema.virtual('MUNICIPIO').get(function MUNICIPIO() {
  return this.properties?.MUNICIPIO;
});
FontanellaSchema.virtual('ID_NIL').get(function ID_NIL() {
  return this.properties?.ID_NIL;
});
FontanellaSchema.virtual('NIL').get(function NIL() {
  return this.properties?.NIL;
});
FontanellaSchema.virtual('LONG_X_4326').get(function LONG_X_4326() {
  return this.properties?.LONG_X_4326;
});
FontanellaSchema.virtual('LAT_Y_4326').get(function LAT_Y_4326() {
  return this.properties?.LAT_Y_4326;
});
FontanellaSchema.virtual('Location').get(function Location() {
  return this.properties?.Location;
});

module.exports = mongoose.model('Fontanella', FontanellaSchema);
