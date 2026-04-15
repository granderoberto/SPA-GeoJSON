const parseNumber = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const validateNearQuery = (query) => {
  const lat = parseNumber(query.lat);
  const lng = parseNumber(query.lng);
  const maxDistanceRaw = query.maxDistance;
  const maxDistance =
    maxDistanceRaw === undefined ? 500 : parseNumber(maxDistanceRaw);

  if (lat === null || Number.isNaN(lat)) {
    return { ok: false, message: 'Parametro lat obbligatorio e numerico', statusCode: 400 };
  }

  if (lng === null || Number.isNaN(lng)) {
    return { ok: false, message: 'Parametro lng obbligatorio e numerico', statusCode: 400 };
  }

  if (lat < -90 || lat > 90) {
    return { ok: false, message: 'lat deve essere compreso tra -90 e 90', statusCode: 400 };
  }

  if (lng < -180 || lng > 180) {
    return { ok: false, message: 'lng deve essere compreso tra -180 e 180', statusCode: 400 };
  }

  if (maxDistance === null || Number.isNaN(maxDistance) || maxDistance <= 0) {
    return {
      ok: false,
      message: 'maxDistance deve essere numerico e positivo',
      statusCode: 400,
    };
  }

  return {
    ok: true,
    values: { lat, lng, maxDistance },
  };
};

module.exports = {
  validateNearQuery,
};