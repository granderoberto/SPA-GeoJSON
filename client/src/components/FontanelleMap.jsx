import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const MILANO_CENTER = [45.4642, 9.19];
const MILANO_ZOOM = 12;

let iconConfigured = false;

const queryPointIcon = L.divIcon({
  className: 'query-point-marker',
  html: '<span></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const ensureLeafletIcon = () => {
  if (iconConfigured) return;

  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });

  iconConfigured = true;
};

function FontanelleMap({
  features,
  queryPoint,
  radiusMeters,
  draggableQueryPoint = false,
  onQueryPointChange,
  routeDestination,
  onRouteError,
  nilBoundaryGeometry,
}) {
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return;

    ensureLeafletIcon();

    const map = L.map(mapElementRef.current).setView(MILANO_CENTER, MILANO_ZOOM);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    let routeRequestCancelled = false;

    layerGroup.clearLayers();

    const mapLayers = [];

    if (
      nilBoundaryGeometry &&
      typeof nilBoundaryGeometry.type === 'string' &&
      Array.isArray(nilBoundaryGeometry.coordinates)
    ) {
      const nilBoundaryLayer = L.geoJSON(
        {
          type: 'Feature',
          geometry: nilBoundaryGeometry,
          properties: {},
        },
        {
          style: {
            color: '#0ea5a4',
            weight: 3,
            fillColor: '#99f6e4',
            fillOpacity: 0.08,
          },
        }
      );
      nilBoundaryLayer.addTo(layerGroup);
      mapLayers.push(nilBoundaryLayer);
    }

    if (
      queryPoint &&
      typeof queryPoint.lat === 'number' &&
      typeof queryPoint.lng === 'number'
    ) {
      const markerLabel = draggableQueryPoint
        ? 'Punto selezionato (trascinabile)'
        : 'Punto inserito';

      const popupContent = `
        <div>
          <strong>${markerLabel}</strong><br/>
          Lat: ${queryPoint.lat.toFixed(6)}<br/>
          Lng: ${queryPoint.lng.toFixed(6)}
        </div>
      `;

      const centerMarker = draggableQueryPoint
        ? L.marker([queryPoint.lat, queryPoint.lng], {
            draggable: true,
            autoPan: true,
            icon: queryPointIcon,
          }).bindPopup(popupContent)
        : L.circleMarker([queryPoint.lat, queryPoint.lng], {
            radius: 7,
            color: '#2563eb',
            fillColor: '#3b82f6',
            fillOpacity: 0.9,
            weight: 2,
          }).bindPopup(popupContent);

      if (draggableQueryPoint && typeof onQueryPointChange === 'function') {
        centerMarker.on('dragend', (event) => {
          const latlng = event.target.getLatLng();
          onQueryPointChange({ lat: latlng.lat, lng: latlng.lng });
        });
      }

      centerMarker.addTo(layerGroup);
      mapLayers.push(centerMarker);

      if (typeof radiusMeters === 'number' && radiusMeters > 0) {
        const radiusCircle = L.circle([queryPoint.lat, queryPoint.lng], {
          radius: radiusMeters,
          color: '#3b82f6',
          fillColor: '#93c5fd',
          fillOpacity: 0.15,
          weight: 1,
        });
        radiusCircle.addTo(layerGroup);
        mapLayers.push(radiusCircle);
      }
    }

    const safeFeatures = Array.isArray(features) ? features : [];

    safeFeatures.forEach((feature) => {
      const coordinates = feature?.geometry?.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) {
        return;
      }

      const [lng, lat] = coordinates;
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        return;
      }

      const properties = feature.properties || {};
      const distanceText =
        typeof feature.distanceMeters === 'number'
          ? `<br/>Distanza: ${Math.round(feature.distanceMeters)} m`
          : '';

      const marker = L.marker([lat, lng]);
      marker.bindPopup(`
        <div>
          <strong>Fontanella</strong><br/>
          NIL: ${properties.NIL || 'n/d'}<br/>
          CAP: ${properties.CAP || 'n/d'}<br/>
          MUNICIPIO: ${properties.MUNICIPIO || 'n/d'}${distanceText}
        </div>
      `);
      marker.addTo(layerGroup);
      mapLayers.push(marker);
    });

    const hasRouteDestination =
      routeDestination &&
      typeof routeDestination.lat === 'number' &&
      typeof routeDestination.lng === 'number';

    const hasQueryPoint =
      queryPoint &&
      typeof queryPoint.lat === 'number' &&
      typeof queryPoint.lng === 'number';

    if (hasRouteDestination && hasQueryPoint) {
      const loadRoute = async () => {
        try {
          if (typeof onRouteError === 'function') {
            onRouteError('');
          }

          const routeUrl =
            'https://router.project-osrm.org/route/v1/foot/' +
            `${queryPoint.lng},${queryPoint.lat};${routeDestination.lng},${routeDestination.lat}` +
            '?overview=full&geometries=geojson';

          const response = await fetch(routeUrl);
          if (!response.ok) {
            throw new Error('Servizio di routing non disponibile.');
          }

          const payload = await response.json();
          const routeCoordinates = payload?.routes?.[0]?.geometry?.coordinates;

          if (!Array.isArray(routeCoordinates) || routeCoordinates.length < 2) {
            throw new Error('Percorso non disponibile per i punti selezionati.');
          }

          if (routeRequestCancelled) return;

          const routeLatLngs = routeCoordinates
            .filter(
              (coordinate) =>
                Array.isArray(coordinate) &&
                coordinate.length >= 2 &&
                typeof coordinate[0] === 'number' &&
                typeof coordinate[1] === 'number'
            )
            .map(([lng, lat]) => [lat, lng]);

          if (routeLatLngs.length < 2) {
            throw new Error('Geometria del percorso non valida.');
          }

          const routeLine = L.polyline(routeLatLngs, {
            color: '#be123c',
            weight: 5,
            opacity: 0.9,
          });

          routeLine.addTo(layerGroup);
          map.fitBounds(routeLine.getBounds().pad(0.2));
        } catch (error) {
          if (routeRequestCancelled) return;
          if (typeof onRouteError === 'function') {
            onRouteError(
              error?.message || 'Impossibile mostrare le indicazioni stradali in questo momento.'
            );
          }
        }
      };

      loadRoute();
    }

    if (mapLayers.length === 0) {
      map.setView(MILANO_CENTER, MILANO_ZOOM);
      return () => {
        routeRequestCancelled = true;
      };
    }

    const group = L.featureGroup(mapLayers);
    map.fitBounds(group.getBounds().pad(0.2));

    return () => {
      routeRequestCancelled = true;
    };
  }, [
    draggableQueryPoint,
    features,
    onQueryPointChange,
    onRouteError,
    queryPoint,
    radiusMeters,
    routeDestination,
    nilBoundaryGeometry,
  ]);

  return <div className="map-container" ref={mapElementRef} />;
}

export default FontanelleMap;