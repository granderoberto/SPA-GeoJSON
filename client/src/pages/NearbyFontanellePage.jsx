import React, { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FontanelleMap from '../components/FontanelleMap';
import PageHeader from '../components/PageHeader';
import {
  AlertMessage,
  EmptyState,
  LoadingState,
} from '../components/FeedbackStates';
import { getNearbyFontanelle } from '../api';

const DEFAULT_MAX_DISTANCE = 500;
const DEFAULT_POINT = { lat: 45.4642, lng: 9.19 };
const RADIUS_PRESETS = [250, 500, 750, 1000];

const parseCoordinate = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const getFeatureKey = (feature, index) =>
  feature?.id || feature?.properties?.objectID || `fontanella-${index}`;

const getDistanceLabel = (distanceMeters) => {
  if (typeof distanceMeters !== 'number') {
    return 'n/d';
  }
  return `${Math.round(distanceMeters)} m`;
};

const getDestinationFromFeature = (feature, index) => {
  const coordinates = feature?.geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }

  const [lng, lat] = coordinates;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return null;
  }

  return {
    id: getFeatureKey(feature, index),
    lat,
    lng,
  };
};

const getGeolocationErrorMessage = (error) => {
  switch (error?.code) {
    case 1:
      return 'Permesso di geolocalizzazione negato. Abilita la posizione nel browser.';
    case 2:
      return 'Impossibile determinare la posizione attuale.';
    case 3:
      return 'Timeout nella geolocalizzazione. Riprova tra poco.';
    default:
      return 'Errore durante la geolocalizzazione.';
  }
};

function NearbyFontanellePage() {
  const [latInput, setLatInput] = useState(String(DEFAULT_POINT.lat));
  const [lngInput, setLngInput] = useState(String(DEFAULT_POINT.lng));

  const [queryPoint, setQueryPoint] = useState(DEFAULT_POINT);
  const [maxDistance, setMaxDistance] = useState(DEFAULT_MAX_DISTANCE);
  const [fontanelle, setFontanelle] = useState([]);
  const [resultCount, setResultCount] = useState(0);
  const [routeDestination, setRouteDestination] = useState(null);
  const [routeErrorMessage, setRouteErrorMessage] = useState('');

  const [geoLoading, setGeoLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const geolocationSupported = useMemo(
    () => typeof navigator !== 'undefined' && 'geolocation' in navigator,
    []
  );

  const orderedFontanelle = [...fontanelle].sort((a, b) => {
    const aDistance =
      typeof a?.distanceMeters === 'number' ? a.distanceMeters : Number.POSITIVE_INFINITY;
    const bDistance =
      typeof b?.distanceMeters === 'number' ? b.distanceMeters : Number.POSITIVE_INFINITY;
    return aDistance - bDistance;
  });

  const validateInput = () => {
    const lat = parseCoordinate(latInput);
    const lng = parseCoordinate(lngInput);

    if (Number.isNaN(lat)) {
      return { ok: false, message: 'Latitudine non valida.' };
    }
    if (Number.isNaN(lng)) {
      return { ok: false, message: 'Longitudine non valida.' };
    }
    if (lat < -90 || lat > 90) {
      return { ok: false, message: 'La latitudine deve essere tra -90 e 90.' };
    }
    if (lng < -180 || lng > 180) {
      return { ok: false, message: 'La longitudine deve essere tra -180 e 180.' };
    }

    return { ok: true, values: { lat, lng } };
  };

  const syncPointInputs = (lat, lng) => {
    setLatInput(lat.toFixed(6));
    setLngInput(lng.toFixed(6));
  };

  const handleRouteError = useCallback((message) => {
    setRouteErrorMessage(message);
  }, []);

  const searchNearby = async ({ lat, lng, radius }) => {
    try {
      setLoading(true);
      const response = await getNearbyFontanelle(lat, lng, radius);

      const data = Array.isArray(response?.data) ? response.data : [];
      const resolvedRadius = response?.maxDistance ?? radius;
      setFontanelle(data);
      setResultCount(response?.count ?? data.length);
      setMaxDistance(resolvedRadius);
      setRouteDestination(null);
      setRouteErrorMessage('');

      const center = response?.center;
      const resolvedPoint =
        center && typeof center.lat === 'number' && typeof center.lng === 'number'
          ? center
          : { lat, lng };

      setQueryPoint(resolvedPoint);
      syncPointInputs(resolvedPoint.lat, resolvedPoint.lng);
    } catch (error) {
      setFontanelle([]);
      setResultCount(0);
      setQueryPoint({ lat, lng });
      setErrorMessage(error?.message || 'Errore durante la ricerca delle fontanelle vicine.');
    } finally {
      setLoading(false);
    }
  };

  const handleQueryPointChange = async (point) => {
    if (!point || typeof point.lat !== 'number' || typeof point.lng !== 'number') {
      return;
    }

    setErrorMessage('');
    setQueryPoint(point);
    syncPointInputs(point.lat, point.lng);

    await searchNearby({
      lat: point.lat,
      lng: point.lng,
      radius: maxDistance,
    });
  };

  const handleRadiusChange = (event) => {
    const selectedRadius = Number(event.target.value);
    if (!Number.isFinite(selectedRadius)) {
      return;
    }
    setMaxDistance(selectedRadius);
    setRouteDestination(null);
    setRouteErrorMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    const validation = validateInput();
    if (!validation.ok) {
      setErrorMessage(validation.message);
      return;
    }

    const { lat, lng } = validation.values;
    await searchNearby({ lat, lng, radius: maxDistance });
  };

  const handleUseCurrentPosition = () => {
    setErrorMessage('');

    if (!geolocationSupported) {
      setErrorMessage('Geolocalizzazione non supportata dal browser in uso.');
      return;
    }

    setGeoLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setGeoLoading(false);
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setQueryPoint({ lat, lng });
        syncPointInputs(lat, lng);
        await searchNearby({ lat, lng, radius: maxDistance });
      },
      (error) => {
        setGeoLoading(false);
        setErrorMessage(getGeolocationErrorMessage(error));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleSearchFromMarker = async () => {
    setErrorMessage('');
    if (!queryPoint) {
      setErrorMessage('Seleziona prima un punto sulla mappa.');
      return;
    }

    await searchNearby({
      lat: queryPoint.lat,
      lng: queryPoint.lng,
      radius: maxDistance,
    });
  };

  const handleToggleRoute = (feature, index) => {
    const destination = getDestinationFromFeature(feature, index);
    if (!destination) {
      setRouteErrorMessage('Impossibile leggere le coordinate della fontanella selezionata.');
      return;
    }

    if (routeDestination?.id === destination.id) {
      setRouteDestination(null);
      setRouteErrorMessage('');
      return;
    }

    setRouteErrorMessage('');
    setRouteDestination(destination);
  };

  return (
    <div className="home nil-page">
      <PageHeader
        title="Fontanelle vicine (punto manuale)"
        subtitle="Usa la tua posizione, inserisci coordinate o trascina il marker sulla mappa"
        description="Scegli un raggio preimpostato e aggiorna la ricerca dal punto desiderato."
      />

      <div className="home-main">
        <section className="status-section panel controls-panel" aria-labelledby="nearby-form-title">
          <h2 id="nearby-form-title">Controlli</h2>

          <form className="coord-form" onSubmit={handleSubmit} aria-describedby="coord-help">
            <div className="coord-field">
              <label htmlFor="lat-input">Latitudine</label>
              <input
                id="lat-input"
                type="number"
                step="any"
                inputMode="decimal"
                value={latInput}
                onChange={(event) => setLatInput(event.target.value)}
                placeholder="Es. 45.4642"
                aria-describedby="coord-help"
              />
            </div>

            <div className="coord-field">
              <label htmlFor="lng-input">Longitudine</label>
              <input
                id="lng-input"
                type="number"
                step="any"
                inputMode="decimal"
                value={lngInput}
                onChange={(event) => setLngInput(event.target.value)}
                placeholder="Es. 9.19"
                aria-describedby="coord-help"
              />
            </div>

            <div className="coord-field">
              <label htmlFor="radius-input">Raggio (m)</label>
              <select
                id="radius-input"
                value={maxDistance}
                onChange={handleRadiusChange}
                aria-describedby="coord-help"
              >
                {RADIUS_PRESETS.map((radius) => (
                  <option key={radius} value={radius}>
                    {radius} m
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Ricerca in corso...' : 'Cerca'}
            </button>

            <button
              type="button"
              className="primary-btn"
              onClick={handleUseCurrentPosition}
              disabled={loading || geoLoading}
            >
              {geoLoading ? 'Recupero posizione...' : 'Usa la mia posizione'}
            </button>

            <button
              type="button"
              className="primary-btn"
              onClick={handleSearchFromMarker}
              disabled={loading || geoLoading}
            >
              {loading ? 'Ricerca in corso...' : 'Cerca dal marker'}
            </button>
          </form>

          <p id="coord-help" className="detail">
            Puoi usare la tua posizione attuale, inserire coordinate in formato decimale oppure trascinare il marker arancione.
          </p>

          {!geolocationSupported && (
            <AlertMessage
              message="Geolocalizzazione non supportata dal browser in uso."
              variant="error"
            />
          )}

          <AlertMessage id="nearby-error" message={errorMessage} variant="error" />
          <AlertMessage message={routeErrorMessage} variant="error" />

          {geoLoading && <LoadingState message="Recupero posizione attuale..." />}
          {loading && <LoadingState message="Ricerca fontanelle in corso..." />}
        </section>

        <section className="status-section panel map-panel" aria-labelledby="nearby-map-title">
          <h2 id="nearby-map-title">Mappa</h2>
          <FontanelleMap
            features={fontanelle}
            queryPoint={queryPoint}
            radiusMeters={maxDistance}
            draggableQueryPoint
            onQueryPointChange={handleQueryPointChange}
            routeDestination={routeDestination}
            onRouteError={handleRouteError}
          />
          <p className="detail detail-spaced">
            Marker arancione: punto selezionabile e trascinabile con aggiornamento automatico. Marker standard: fontanelle entro il raggio.
          </p>
          {routeDestination && (
            <p className="detail">
              Indicazioni attive verso la fontanella selezionata nell'elenco.
            </p>
          )}
        </section>

        <section className="status-section panel results-panel" aria-labelledby="nearby-results-title">
          <h2 id="nearby-results-title">Risultati</h2>
          {!loading && !errorMessage && !queryPoint && (
            <EmptyState message="Inserisci coordinate e premi Cerca." />
          )}

          {!loading && !errorMessage && queryPoint && (
            <div className="detail-list" aria-live="polite">
              <p className="result-kpi">
                Fontanelle trovate: <strong>{resultCount}</strong>
              </p>
              <p>
                Raggio: <strong>{maxDistance} m</strong>
              </p>

              {resultCount > 0 && (
                <div className="nearby-list" aria-label="Elenco fontanelle trovate">
                  {orderedFontanelle.map((feature, index) => {
                    const properties = feature?.properties || {};
                    const itemId = getFeatureKey(feature, index);
                    const directionsActive = routeDestination?.id === itemId;

                    return (
                      <article key={itemId} className="nearby-item">
                        <p className="nearby-item-title">
                          Fontanella {index + 1} - distanza{' '}
                          <strong>{getDistanceLabel(feature?.distanceMeters)}</strong>
                        </p>
                        <p>
                          NIL: <strong>{properties.NIL || 'n/d'}</strong>
                        </p>
                        <p>
                          CAP: <strong>{properties.CAP || 'n/d'}</strong>
                        </p>
                        <p>
                          Municipio: <strong>{properties.MUNICIPIO || 'n/d'}</strong>
                        </p>
                        <p>
                          Posizione: <strong>{properties.Location || 'n/d'}</strong>
                        </p>
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => handleToggleRoute(feature, index)}
                        >
                          {directionsActive
                            ? 'Nascondi indicazioni stradali'
                            : 'Indicazioni stradali'}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}

              {resultCount === 0 && (
                <EmptyState message="Nessuna fontanella trovata nel raggio indicato." />
              )}
            </div>
          )}
        </section>

        <section className="info-section panel">
          <Link to="/" className="back-link">
            Torna alla Home
          </Link>
        </section>
      </div>
    </div>
  );
}

export default NearbyFontanellePage;