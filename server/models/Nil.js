const mongoose = require('mongoose');

const NilPropertiesSchema = new mongoose.Schema(
  {
    OBJECTID: { type: Number },
    ID_NIL: { type: Number },
    NIL: { type: String },
    Valido_dal: { type: String },
    Valido_al: { type: String },
    Fonte: { type: String },
    Shape_Length: { type: Number },
    Shape_Area: { type: Number },
  },
  { _id: false }
);

// Il DB reale usa documenti GeoJSON Feature con attributi in properties.
const NilSchema = new mongoose.Schema(
  {
    type: { type: String, default: 'Feature' },
    id: { type: mongoose.Schema.Types.Mixed },
    geometry: {
      type: { type: String, enum: ['Polygon', 'MultiPolygon'] },
      coordinates: { type: mongoose.Schema.Types.Mixed },
    },
    properties: NilPropertiesSchema,
  },
  {
    collection: 'nil',
    strict: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

NilSchema.index({ geometry: '2dsphere' });

// Alias legacy per evitare rotture con codice esistente.
NilSchema.virtual('OBJECTID').get(function OBJECTID() {
  return this.properties?.OBJECTID;
});
NilSchema.virtual('ID_NIL').get(function ID_NIL() {
  return this.properties?.ID_NIL;
});
NilSchema.virtual('NIL').get(function NIL() {
  return this.properties?.NIL;
});
NilSchema.virtual('Valido_dal').get(function Valido_dal() {
  return this.properties?.Valido_dal;
});
NilSchema.virtual('Valido_al').get(function Valido_al() {
  return this.properties?.Valido_al;
});
NilSchema.virtual('Fonte').get(function Fonte() {
  return this.properties?.Fonte;
});
NilSchema.virtual('Shape_Length').get(function Shape_Length() {
  return this.properties?.Shape_Length;
});
NilSchema.virtual('Shape_Area').get(function Shape_Area() {
  return this.properties?.Shape_Area;
});

module.exports = mongoose.model('Nil', NilSchema);
