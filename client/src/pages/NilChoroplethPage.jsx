import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import PageHeader from '../components/PageHeader';
import {
  AlertMessage,
  EmptyState,
  LoadingState,
} from '../components/FeedbackStates';
import { getFontanelleInNilByDocId, getNilChoroplethData } from '../api';

const MILANO_CENTER = [45.4642, 9.19];
const MILANO_ZOOM = 11;

const LIGHT_BLUE = [219, 234, 254];
const DARK_BLUE = [30, 58, 138];

const interpolateColor = (ratio) => {
  const channel = (index) =>
    Math.round(LIGHT_BLUE[index] + (DARK_BLUE[index] - LIGHT_BLUE[index]) * ratio);

  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
};

const getFillColor = (value, min, max) => {
  if (!Number.isFinite(value)) {
    return interpolateColor(0);
  }

  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    return interpolateColor(0.6);
  }

  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return interpolateColor(ratio);
};

function NilChoroplethPage() {
  const [choroplethFeatures, setChoroplethFeatures] = useState([]);
  const [fontanelleFeatures, setFontanelleFeatures] = useState([]);
  const [selectedNil, setSelectedNil] = useState(null);

  const [loadingChoropleth, setLoadingChoropleth] = useState(true);
  const [loadingFontanelle, setLoadingFontanelle] = useState(false);
  const [choroplethError, setChoroplethError] = useState('');
  const [selectionError, setSelectionError] = useState('');

  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const choroplethLayerGroupRef = useRef(null);
  const fontanelleLayerGroupRef = useRef(null);
  const geoJsonLayerRef = useRef(null);
  const selectedNilDocIdRef = useRef(null);

  const range = useMemo(() => {
    const counts = choroplethFeatures
      .map((feature) => Number(feature?.properties?.numero_fontanelle))
      .filter((value) => Number.isFinite(value));

    if (counts.length === 0) {
      return { min: 0, max: 0, mid: 0 };
    }

    const min = Math.min(...counts);
    const max = Math.max(...counts);
    const mid = Math.round((min + max) / 2);
    return { min, max, mid };
  }, [choroplethFeatures]);

  const loadFontanelleForNil = async (nilDocId, nilName, expectedCount) => {
    if (!nilDocId) {
      return;
    }

    try {
      setLoadingFontanelle(true);
      setSelectionError('');
      selectedNilDocIdRef.current = String(nilDocId);

      // Pulisce subito i marker del NIL precedente per evitare fitBounds su dati stale.
      setFontanelleFeatures([]);

      const response = await getFontanelleInNilByDocId(nilDocId);

      if (selectedNilDocIdRef.current !== String(nilDocId)) {
        return;
      }

      const data = Array.isArray(response?.data) ? response.data : [];
      const resolvedNilName = response?.nil?.nil || nilName || 'n/d';

      setSelectedNil({
        nil_doc_id: String(nilDocId),
        nil: resolvedNilName,
        numero_fontanelle: Number.isFinite(expectedCount) ? expectedCount : data.length,
      });
      setFontanelleFeatures(data);
    } catch (error) {
      if (selectedNilDocIdRef.current !== String(nilDocId)) {
        return;
      }

      setFontanelleFeatures([]);
      setSelectionError(error?.message || 'Errore durante il caricamento delle fontanelle del NIL selezionato.');
    } finally {
      if (selectedNilDocIdRef.current === String(nilDocId)) {
        setLoadingFontanelle(false);
      }
    }
  };

  useEffect(() => {
    const loadChoroplethData = async () => {
      try {
        setLoadingChoropleth(true);
        setChoroplethError('');

        const response = await getNilChoroplethData();
        const data = Array.isArray(response?.features) ? response.features : [];
        setChoroplethFeatures(data);
      } catch (error) {
        setChoroplethFeatures([]);
        setChoroplethError(error?.message || 'Errore durante il caricamento della mappa choropleth.');
      } finally {
        setLoadingChoropleth(false);
      }
    };

    loadChoroplethData();
  }, []);

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) {
      return;
    }

    const map = L.map(mapElementRef.current).setView(MILANO_CENTER, MILANO_ZOOM);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const choroplethLayerGroup = L.layerGroup().addTo(map);
    const fontanelleLayerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    choroplethLayerGroupRef.current = choroplethLayerGroup;
    fontanelleLayerGroupRef.current = fontanelleLayerGroup;

    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
      choroplethLayerGroupRef.current = null;
      fontanelleLayerGroupRef.current = null;
      geoJsonLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = choroplethLayerGroupRef.current;

    if (!map || !layerGroup) {
      return;
    }

    layerGroup.clearLayers();
    geoJsonLayerRef.current = null;

    if (!Array.isArray(choroplethFeatures) || choroplethFeatures.length === 0) {
      map.setView(MILANO_CENTER, MILANO_ZOOM);
      return;
    }

    const layer = L.geoJSON(choroplethFeatures, {
      style: (feature) => {
        const nilDocId = String(feature?.properties?.nil_doc_id || '');
        const count = Number(feature?.properties?.numero_fontanelle) || 0;
        const isSelected = selectedNil?.nil_doc_id === nilDocId;

        return {
          fillColor: getFillColor(count, range.min, range.max),
          weight: isSelected ? 2.5 : 1,
          opacity: 1,
          color: isSelected ? '#0f172a' : '#f8fafc',
          fillOpacity: isSelected ? 0.92 : 0.82,
        };
      },
      onEachFeature: (feature, polygonLayer) => {
        const nilDocId = String(feature?.properties?.nil_doc_id || '');
        const nilName = feature?.properties?.nil || 'n/d';
        const count = Number(feature?.properties?.numero_fontanelle) || 0;

        polygonLayer.bindPopup(
          `<div><strong>${nilName}</strong><br/>Fontanelle: ${count}</div>`
        );

        polygonLayer.on({
          click: () => {
            setSelectedNil({
              nil_doc_id: nilDocId,
              nil: nilName,
              numero_fontanelle: count,
            });
            loadFontanelleForNil(nilDocId, nilName, count);
          },
          mouseover: () => {
            polygonLayer.setStyle({
              weight: 2,
              color: '#0f172a',
              fillOpacity: 0.9,
            });
          },
          mouseout: () => {
            if (geoJsonLayerRef.current) {
              geoJsonLayerRef.current.resetStyle(polygonLayer);
            }
          },
        });
      },
    });

    layer.addTo(layerGroup);
    geoJsonLayerRef.current = layer;

    const bounds = layer.getBounds();
    if (bounds.isValid() && !selectedNil) {
      map.fitBounds(bounds.pad(0.06));
    } else if (!selectedNil) {
      map.setView(MILANO_CENTER, MILANO_ZOOM);
    }
  }, [choroplethFeatures, range.max, range.min, selectedNil]);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = fontanelleLayerGroupRef.current;

    if (!map || !layerGroup) {
      return;
    }

    layerGroup.clearLayers();

    const markers = [];

    fontanelleFeatures.forEach((feature) => {
      const coordinates = feature?.geometry?.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) {
        return;
      }

      const [lng, lat] = coordinates;
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        return;
      }

      const properties = feature?.properties || {};
      const marker = L.circleMarker([lat, lng], {
        radius: 5,
        color: '#1d4ed8',
        fillColor: '#60a5fa',
        fillOpacity: 0.95,
        weight: 1.5,
      }).bindPopup(
        `<div><strong>Fontanella</strong><br/>NIL: ${properties.NIL || selectedNil?.nil || 'n/d'}<br/>CAP: ${properties.CAP || 'n/d'}<br/>MUNICIPIO: ${properties.MUNICIPIO || 'n/d'}</div>`
      );

      marker.addTo(layerGroup);
      markers.push(marker);
    });

    if (markers.length > 0) {
      const markerGroup = L.featureGroup(markers);
      map.fitBounds(markerGroup.getBounds().pad(0.2));
      return;
    }

    if (selectedNil && geoJsonLayerRef.current) {
      geoJsonLayerRef.current.eachLayer((layer) => {
        const layerNilDocId = String(layer?.feature?.properties?.nil_doc_id || '');
        if (layerNilDocId === selectedNil.nil_doc_id) {
          const bounds = layer.getBounds();
          if (bounds?.isValid()) {
            map.fitBounds(bounds.pad(0.1));
          }
        }
      });
    }
  }, [fontanelleFeatures, selectedNil]);

  return (
    <div className="home nil-page">
      <PageHeader
        title="Mappa choropleth NIL"
        subtitle="Distribuzione delle fontanelle per NIL"
        description="Blu scuro: piu fontanelle. Blu chiaro: meno fontanelle."
      />

      <div className="home-main">
        <section className="status-section panel results-panel" aria-labelledby="choropleth-map-title">
          <h2 id="choropleth-map-title">Mappa</h2>

          {loadingChoropleth && <LoadingState message="Caricamento dati choropleth NIL..." />}
          {!loadingChoropleth && (
            <AlertMessage id="choropleth-error" message={choroplethError} variant="error" />
          )}
          {!loadingChoropleth && !choroplethError && choroplethFeatures.length === 0 && (
            <EmptyState message="Nessun dato disponibile per la mappa choropleth." />
          )}

          {loadingFontanelle && (
            <LoadingState message="Caricamento fontanelle del NIL selezionato..." />
          )}
          {!loadingChoropleth && (
            <AlertMessage id="choropleth-selection-error" message={selectionError} variant="error" />
          )}

          <div className="map-container" ref={mapElementRef} />

          {!loadingChoropleth && !choroplethError && choroplethFeatures.length > 0 && (
            <div className="choropleth-legend" aria-label="Legenda scala colore NIL">
              <p className="detail legend-title">Legenda (numero fontanelle)</p>
              <div className="legend-scale" role="list">
                <div className="legend-item" role="listitem">
                  <span
                    className="legend-swatch"
                    style={{ backgroundColor: getFillColor(range.min, range.min, range.max) }}
                    aria-hidden="true"
                  />
                  <span>{range.min}</span>
                </div>
                <div className="legend-item" role="listitem">
                  <span
                    className="legend-swatch"
                    style={{ backgroundColor: getFillColor(range.mid, range.min, range.max) }}
                    aria-hidden="true"
                  />
                  <span>{range.mid}</span>
                </div>
                <div className="legend-item" role="listitem">
                  <span
                    className="legend-swatch"
                    style={{ backgroundColor: getFillColor(range.max, range.min, range.max) }}
                    aria-hidden="true"
                  />
                  <span>{range.max}</span>
                </div>
              </div>
            </div>
          )}

          {!loadingChoropleth && !choroplethError && (
            <div className="choropleth-selection-info" aria-live="polite">
              {!selectedNil && (
                <EmptyState message="Clicca su un NIL per visualizzare le fontanelle della zona." />
              )}
              {selectedNil && (
                <div className="detail-list">
                  <p>
                    NIL selezionato: <strong>{selectedNil.nil || 'n/d'}</strong>
                  </p>
                  <p className="result-kpi">
                    Fontanelle trovate: <strong>{fontanelleFeatures.length}</strong>
                  </p>
                  {!loadingFontanelle && !selectionError && fontanelleFeatures.length === 0 && (
                    <EmptyState message="Nessuna fontanella trovata nel NIL selezionato." />
                  )}
                </div>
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

export default NilChoroplethPage;
