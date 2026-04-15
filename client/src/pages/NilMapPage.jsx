import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FontanelleMap from '../components/FontanelleMap';
import PageHeader from '../components/PageHeader';
import {
  AlertMessage,
  EmptyState,
  LoadingState,
} from '../components/FeedbackStates';
import {
  getFontanelleByNilName,
  getFontanelleInNilByDocId,
  getNilList,
} from '../api';

function NilMapPage() {
  const [nilList, setNilList] = useState([]);
  const [selectedNilDocId, setSelectedNilDocId] = useState('');
  const [nilNameInput, setNilNameInput] = useState('');
  const [selectedNilInfo, setSelectedNilInfo] = useState(null);
  const [fontanelleFeatures, setFontanelleFeatures] = useState([]);
  const [searchMode, setSearchMode] = useState('none');
  const [hasSearched, setHasSearched] = useState(false);

  const [loadingNil, setLoadingNil] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const normalizedInput = nilNameInput.trim().toLowerCase();

  const nilSuggestions = useMemo(() => {
    if (!normalizedInput) {
      return [];
    }

    return nilList
      .filter((item) => String(item?.nil || '').toLowerCase().includes(normalizedInput))
      .slice(0, 8);
  }, [nilList, normalizedInput]);

  useEffect(() => {
    const loadNilList = async () => {
      try {
        setLoadingNil(true);
        setErrorMessage('');
        const response = await getNilList();
        const list = Array.isArray(response?.data) ? response.data : [];

        const sorted = [...list].sort((a, b) =>
          String(a.nil || '').localeCompare(String(b.nil || ''), 'it', {
            sensitivity: 'base',
          })
        );

        setNilList(sorted);
      } catch (error) {
        setErrorMessage(error?.message || 'Errore nel caricamento della lista NIL');
      } finally {
        setLoadingNil(false);
      }
    };

    loadNilList();
  }, []);

  const runSearchByDocId = async (nilDocId) => {
    try {
      setLoadingResults(true);
      setErrorMessage('');
      setHasSearched(true);
      const response = await getFontanelleInNilByDocId(nilDocId);
      setSelectedNilInfo(response?.nil || null);
      setFontanelleFeatures(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      setSelectedNilInfo(null);
      setFontanelleFeatures([]);
      setErrorMessage(error?.message || 'Errore durante la ricerca delle fontanelle');
    } finally {
      setLoadingResults(false);
    }
  };

  const runSearchByName = async (nilName) => {
    try {
      setLoadingResults(true);
      setErrorMessage('');
      setHasSearched(true);
      const response = await getFontanelleByNilName(nilName);
      setSelectedNilInfo(response?.nil || null);
      setFontanelleFeatures(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      setSelectedNilInfo(null);
      setFontanelleFeatures([]);
      setErrorMessage(error?.message || 'Errore durante la ricerca delle fontanelle');
    } finally {
      setLoadingResults(false);
    }
  };

  useEffect(() => {
    if (!selectedNilDocId || searchMode !== 'dropdown') {
      return;
    }

    runSearchByDocId(selectedNilDocId);
  }, [selectedNilDocId, searchMode]);

  const handleNilSelectChange = (event) => {
    const value = event.target.value;
    setSearchMode('dropdown');
    setErrorMessage('');
    setNilNameInput('');
    setSelectedNilDocId(value);

    if (!value) {
      setHasSearched(false);
      setSelectedNilInfo(null);
      setFontanelleFeatures([]);
    }
  };

  const handleSearchByName = async (event) => {
    event.preventDefault();
    const nilName = nilNameInput.trim();

    if (!nilName) {
      setSearchMode('text');
      setHasSearched(false);
      setSelectedNilDocId('');
      setSelectedNilInfo(null);
      setFontanelleFeatures([]);
      setErrorMessage('Inserisci il nome di un NIL prima di avviare la ricerca.');
      return;
    }

    const exactMatch = nilList.find(
      (item) => String(item?.nil || '').toLowerCase() === nilName.toLowerCase()
    );

    setSearchMode('text');
    setSelectedNilDocId(exactMatch?.nil_doc_id || '');
    await runSearchByName(nilName);
  };

  const handleNilInputChange = (event) => {
    const value = event.target.value;
    const normalizedValue = value.trim().toLowerCase();

    setNilNameInput(value);
    setSearchMode('text');
    setErrorMessage('');

    if (!normalizedValue) {
      setSelectedNilDocId('');
      return;
    }

    const exactMatch = nilList.find(
      (item) => String(item?.nil || '').toLowerCase() === normalizedValue
    );

    setSelectedNilDocId(exactMatch?.nil_doc_id || '');
  };

  const handleSuggestionSelect = (suggestion) => {
    setNilNameInput(suggestion.nil || '');
    setSelectedNilDocId(suggestion.nil_doc_id || '');
    setSearchMode('dropdown');
    setErrorMessage('');
  };

  const selectedNilName = useMemo(() => {
    const item = nilList.find((nil) => nil.nil_doc_id === selectedNilDocId);
    return item?.nil || '';
  }, [nilList, selectedNilDocId]);

  return (
    <div className="home nil-page">
      <PageHeader
        title="Fontanelle per NIL"
        subtitle="Seleziona un NIL e visualizza su mappa le fontanelle contenute nella sua area"
        description="La ricerca usa relazione spaziale NIL -> fontanelle (contenimento geometrico)."
      />

      <div className="home-main">
        <section className="status-section panel controls-panel" aria-labelledby="nil-controls-title">
          <h2 id="nil-controls-title">Controlli</h2>
          {loadingNil ? (
            <LoadingState message="Caricamento lista NIL..." />
          ) : (
            <div className="nil-controls">
              <label htmlFor="nil-select">NIL</label>
              <select
                id="nil-select"
                aria-describedby="nil-help"
                value={selectedNilDocId}
                onChange={handleNilSelectChange}
              >
                <option value="">Seleziona un NIL</option>
                {nilList.map((nil) => (
                  <option key={nil.nil_doc_id} value={nil.nil_doc_id}>
                    {nil.nil}
                  </option>
                ))}
              </select>
              <p id="nil-help" className="detail">
                La lista e ordinata alfabeticamente.
              </p>

              <form className="nil-search-form" onSubmit={handleSearchByName}>
                <label htmlFor="nil-name-input">Nome NIL (testo libero)</label>
                <div className="action-row">
                  <input
                    id="nil-name-input"
                    type="text"
                    value={nilNameInput}
                    onChange={handleNilInputChange}
                    placeholder="Es. DUOMO"
                    autoComplete="off"
                  />
                  <button type="submit" className="primary-btn" disabled={loadingResults}>
                    {loadingResults ? 'Ricerca in corso...' : 'Cerca per nome'}
                  </button>
                </div>

                {normalizedInput && nilSuggestions.length > 0 && (
                  <div className="nil-suggestions" role="listbox" aria-label="Suggerimenti NIL">
                    {nilSuggestions.map((suggestion) => (
                      <button
                        key={suggestion.nil_doc_id}
                        type="button"
                        className="nil-suggestion-item"
                        onClick={() => handleSuggestionSelect(suggestion)}
                      >
                        {suggestion.nil}
                      </button>
                    ))}
                  </div>
                )}
              </form>
            </div>
          )}

          <AlertMessage id="nil-error" message={errorMessage} variant="error" />

          {loadingResults && (
            <LoadingState message="Caricamento fontanelle nel NIL..." />
          )}
        </section>

        <section className="status-section panel results-panel" aria-labelledby="nil-results-title">
          <h2 id="nil-results-title">Risultati</h2>
          {!hasSearched && !loadingNil && !loadingResults && !errorMessage && (
            <EmptyState message="Seleziona un NIL dalla lista o inserisci il nome manualmente." />
          )}

          {hasSearched && !loadingResults && !errorMessage && (
            <div className="detail-list" aria-live="polite">
              <p>
                NIL: <strong>{selectedNilInfo?.nil || selectedNilName || 'n/d'}</strong>
              </p>
              <p className="result-kpi">
                Fontanelle trovate: <strong>{fontanelleFeatures.length}</strong>
              </p>
              {fontanelleFeatures.length === 0 && (
                <EmptyState message="Nessuna fontanella trovata per il NIL selezionato." />
              )}
            </div>
          )}
        </section>

        <section className="status-section panel map-panel" aria-labelledby="nil-map-title">
          <h2 id="nil-map-title">Mappa</h2>
          <FontanelleMap
            features={fontanelleFeatures}
            nilBoundaryGeometry={selectedNilInfo?.geometry || null}
          />
          <p className="detail detail-spaced">
            Contorno verde acqua: confine del NIL selezionato. Marker: fontanelle contenute nel poligono.
          </p>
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

export default NilMapPage;