import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import PageHeader from '../components/PageHeader';
import { LoadingState } from '../components/FeedbackStates';
import FontanelleMap from '../components/FontanelleMap';
import {
  getDbStatus,
  getFontanelleByNilName,
  getFontanelleStatsByNil,
  getHealth,
  getNearbyFontanelle,
  getNilList,
} from '../api';

const PREVIEW_POINT = { lat: 45.4642, lng: 9.19 };
const PREVIEW_RADIUS_METERS = 900;
const PREVIEW_MAX_ITEMS = 18;

const formatNumber = (value) =>
  typeof value === 'number' ? value.toLocaleString('it-IT') : 'n/d';

function Home() {
  const [apiStatus, setApiStatus] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);
  const [nilPreview, setNilPreview] = useState({ count: null, first: null });
  const [duomoTest, setDuomoTest] = useState({ status: null, count: null });
  const [statsRows, setStatsRows] = useState([]);
  const [previewFeatures, setPreviewFeatures] = useState([]);
  const [dashboardError, setDashboardError] = useState('');
  const [loading, setLoading] = useState(true);

  const totalFontanelle = useMemo(
    () => statsRows.reduce((sum, item) => sum + (Number(item?.numero_fontanelle) || 0), 0),
    [statsRows]
  );

  const nilWithFontanelle = useMemo(
    () => statsRows.filter((item) => Number(item?.numero_fontanelle) > 0).length,
    [statsRows]
  );

  const topNil = useMemo(() => {
    if (statsRows.length === 0) {
      return null;
    }

    return [...statsRows].sort((a, b) => {
      const countA = Number(a?.numero_fontanelle) || 0;
      const countB = Number(b?.numero_fontanelle) || 0;
      return countB - countA;
    })[0];
  }, [statsRows]);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        setDashboardError('');

        const [
          healthData,
          dbData,
          nilData,
          duomoData,
          statsData,
          nearbyData,
        ] = await Promise.all([
          getHealth(),
          getDbStatus(),
          getNilList(),
          getFontanelleByNilName('DUOMO'),
          getFontanelleStatsByNil(),
          getNearbyFontanelle(
            PREVIEW_POINT.lat,
            PREVIEW_POINT.lng,
            PREVIEW_RADIUS_METERS
          ),
        ]);

        setApiStatus(healthData);
        setDbStatus(dbData);
        setNilPreview({
          count: nilData?.count ?? 0,
          first: nilData?.data?.[0]?.nil ?? null,
        });
        setDuomoTest({
          status: duomoData?.status || 'ok',
          count: duomoData?.count ?? 0,
        });

        setStatsRows(Array.isArray(statsData?.data) ? statsData.data : []);

        const nearbyFeatures = Array.isArray(nearbyData?.data) ? nearbyData.data : [];
        setPreviewFeatures(nearbyFeatures.slice(0, PREVIEW_MAX_ITEMS));
      } catch (err) {
        const message = err?.message || 'Backend non raggiungibile';
        setApiStatus({ status: 'error', message: 'Backend non raggiungibile' });
        setDbStatus({ status: 'error', message });
        setNilPreview({ count: null, first: null });
        setDuomoTest({ status: 'error', count: null });
        setStatsRows([]);
        setPreviewFeatures([]);
        setDashboardError(message);
      } finally {
        setLoading(false);
      }
    };

    checkBackend();
  }, []);

  return (
    <div className="home">
      <PageHeader
        title="Fontanelle Milano"
        subtitle="Dashboard geospaziale per fontanelle e NIL del Comune di Milano"
        description="Monitora statistiche principali, visualizza un'anteprima mappa e accedi rapidamente agli strumenti di analisi."
      />

      <div className="home-main">
        <section className="status-section panel" aria-labelledby="dashboard-kpi-title">
          <h2 id="dashboard-kpi-title">Panoramica rapida</h2>
          {loading ? (
            <LoadingState message="Caricamento indicatori dashboard..." />
          ) : (
            <div className="kpi-grid" aria-live="polite">
              <article className="kpi-card">
                <p className="kpi-label">Fontanelle totali</p>
                <p className="kpi-value">{formatNumber(totalFontanelle)}</p>
              </article>
              <article className="kpi-card">
                <p className="kpi-label">NIL totali</p>
                <p className="kpi-value">{formatNumber(nilPreview.count)}</p>
              </article>
              <article className="kpi-card">
                <p className="kpi-label">NIL con fontanelle</p>
                <p className="kpi-value">{formatNumber(nilWithFontanelle)}</p>
              </article>
              <article className="kpi-card">
                <p className="kpi-label">NIL con piu fontanelle</p>
                <p className="kpi-value-small">
                  {topNil?.nil || 'n/d'}
                  {topNil
                    ? ` (${Number(topNil.numero_fontanelle) || 0})`
                    : ''}
                </p>
              </article>
            </div>
          )}
          {!loading && dashboardError && (
            <p className="detail">Alcuni indicatori non sono disponibili: {dashboardError}</p>
          )}
        </section>

        <section className="status-section panel map-panel" aria-labelledby="preview-map-title">
          <h2 id="preview-map-title">Anteprima mappa fontanelle</h2>
          {loading ? (
            <LoadingState message="Caricamento anteprima mappa..." />
          ) : (
            <>
              <FontanelleMap
                features={previewFeatures}
                queryPoint={PREVIEW_POINT}
                radiusMeters={PREVIEW_RADIUS_METERS}
              />
              <p className="detail detail-spaced">
                Vista campione sul centro di Milano con raggio {PREVIEW_RADIUS_METERS} m e fino a {PREVIEW_MAX_ITEMS} fontanelle.
              </p>
            </>
          )}
        </section>

        <section className="info-section panel" aria-labelledby="funzionalita-title">
          <h2 id="funzionalita-title">Accesso rapido</h2>
          <p className="detail">Apri direttamente la funzione che ti serve:</p>
          <div className="quick-actions" role="list">
            <Link to="/nearby-map" className="action-link" role="listitem">
              Ricerca su mappa (posizione, marker e percorso)
            </Link>
            <Link to="/nil-map" className="action-link" role="listitem">
              Ricerca per NIL
            </Link>
            <Link to="/nil-stats" className="action-link" role="listitem">
              Tabella fontanelle per NIL
            </Link>
            <Link to="/nil-choropleth" className="action-link" role="listitem">
              Mappa choropleth NIL
            </Link>
          </div>
        </section>

        <section className="info-section panel" aria-labelledby="strumenti-title">
          <h2 id="strumenti-title">Cosa puoi fare</h2>
          <div className="feature-grid">
            <article className="feature-card">
              <h3>Ricerca spaziale puntuale</h3>
              <p className="detail">
                Imposta un punto con coordinate, geolocalizzazione o marker trascinabile e scegli il raggio di analisi.
              </p>
            </article>
            <article className="feature-card">
              <h3>Indicazioni stradali</h3>
              <p className="detail">
                Dall'elenco risultati puoi attivare su richiesta il percorso dal punto selezionato alla fontanella scelta.
              </p>
            </article>
            <article className="feature-card">
              <h3>Analisi per NIL</h3>
              <p className="detail">
                Consulta mappa NIL, statistiche aggregate e vista choropleth per confrontare la distribuzione delle fontanelle.
              </p>
            </article>
          </div>
        </section>

        <section className="info-section panel" aria-labelledby="dati-title">
          <h2 id="dati-title">Dati disponibili</h2>
          <ul>
            <li>
              <strong>Fontanelle</strong> — punti di erogazione acqua nel
              territorio comunale
            </li>
            <li>
              <strong>NIL</strong> — Nuclei di Identità Locale, le 88 zone in
              cui è suddivisa Milano
            </li>
          </ul>
          <p className="note">
            Le ricerche mostrano punti fontanella, distanza dal punto selezionato e dettagli base (NIL, CAP, MUNICIPIO).
          </p>
        </section>

        <section className="status-section panel system-panel" aria-labelledby="stato-sistema-title">
          <h2 id="stato-sistema-title">Stato del sistema (tecnico)</h2>
          <p className="detail">
            Sezione utile per verificare API e database durante i test.
          </p>
          <details className="system-details">
            <summary>Mostra dettagli di stato</summary>
            {loading ? (
              <LoadingState message="Verifica connessioni in corso..." />
            ) : (
              <div className="status-grid" aria-live="polite">
                <div className="status-card">
                  <h3>API Backend</h3>
                  <StatusBadge status={apiStatus?.status} />
                  <p>{apiStatus?.message}</p>
                </div>
                <div className="status-card">
                  <h3>Database MongoDB</h3>
                  <StatusBadge status={dbStatus?.status} />
                  <p>{dbStatus?.message}</p>
                  {dbStatus?.database && (
                    <p className="detail">
                      Database: <code>{dbStatus.database}</code>
                    </p>
                  )}
                  {dbStatus?.collections && (
                    <p className="detail">
                      Collection: {dbStatus.collections.join(', ')}
                    </p>
                  )}
                </div>
              </div>
            )}
            {!loading && (
              <div className="detail-list" aria-live="polite">
                <p className="detail">
                  NIL caricati (test API): {nilPreview.count ?? 'n/d'}
                  {nilPreview.first ? ` - primo NIL: ${nilPreview.first}` : ''}
                </p>
                <p className="detail">
                  Test ricerca spaziale DUOMO: {duomoTest.status || 'n/d'}
                  {duomoTest.count !== null
                    ? ` - fontanelle trovate: ${duomoTest.count}`
                    : ''}
                </p>
              </div>
            )}
          </details>
        </section>
      </div>
    </div>
  );
}

export default Home;