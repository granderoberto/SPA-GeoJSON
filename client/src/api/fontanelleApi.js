import { get } from './apiClient';

const getFontanelleByNilName = (nilName) =>
  get('/fontanelle/in-nil', {
    nilName,
  });

const getFontanelleInNilByDocId = (nilDocId) =>
  get('/fontanelle/in-nil', {
    nilDocId,
  });

// Alias legacy: non rappresenta un join su ID_NIL delle fontanelle,
// usa l'identificativo documento del NIL e query spaziale lato backend.
const getFontanelleByNilId = (idNil) => getFontanelleInNilByDocId(idNil);

const getNearbyFontanelle = (lat, lng, maxDistance = 500) =>
  get('/fontanelle/near', {
    lat,
    lng,
    maxDistance,
  });

const getFontanelleStatsByNil = () => get('/stats/fontanelle-per-nil');

export {
  getFontanelleByNilName,
  getFontanelleInNilByDocId,
  getFontanelleByNilId,
  getNearbyFontanelle,
  getFontanelleStatsByNil,
};