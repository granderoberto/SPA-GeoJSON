import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import {
  AlertMessage,
  EmptyState,
  LoadingState,
} from '../components/FeedbackStates';
import { getFontanelleStatsByNil } from '../api';

const sortByCountDesc = (rows) =>
  [...rows].sort((a, b) => {
    const countA = Number(a?.numero_fontanelle) || 0;
    const countB = Number(b?.numero_fontanelle) || 0;

    if (countB !== countA) {
      return countB - countA;
    }

    return String(a?.nil || '').localeCompare(String(b?.nil || ''), 'it', {
      sensitivity: 'base',
    });
  });

function NilStatsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        setErrorMessage('');

        const response = await getFontanelleStatsByNil();
        const data = Array.isArray(response?.data) ? response.data : [];
        setRows(sortByCountDesc(data));
      } catch (error) {
        setRows([]);
        setErrorMessage(error?.message || 'Errore durante il caricamento delle statistiche NIL.');
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const totalFontanelle = useMemo(
    () => rows.reduce((sum, item) => sum + (Number(item?.numero_fontanelle) || 0), 0),
    [rows]
  );

  return (
    <div className="home nil-page">
      <PageHeader
        title="Tabella fontanelle per NIL"
        subtitle="Numero di fontanelle per ciascun NIL"
        description="I risultati sono ordinati in ordine decrescente per numero di fontanelle."
      />

      <div className="home-main">
        <section className="status-section panel results-panel" aria-labelledby="nil-stats-title">
          <h2 id="nil-stats-title">Risultati</h2>

          {loading && <LoadingState message="Caricamento statistiche NIL..." />}

          {!loading && <AlertMessage id="nil-stats-error" message={errorMessage} variant="error" />}

          {!loading && !errorMessage && rows.length === 0 && (
            <EmptyState message="Nessun dato disponibile per le statistiche NIL." />
          )}

          {!loading && !errorMessage && rows.length > 0 && (
            <>
              <p className="detail" aria-live="polite">
                NIL totali: <strong>{rows.length}</strong> - Fontanelle totali: <strong>{totalFontanelle}</strong>
              </p>
              <div className="stats-table-wrap">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th scope="col">Nome NIL</th>
                      <th scope="col">Numero fontanelle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => (
                      <tr key={item.nil_doc_id || item.id_nil || item.nil}>
                        <td>{item.nil || 'n/d'}</td>
                        <td>{Number(item.numero_fontanelle) || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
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

export default NilStatsPage;
