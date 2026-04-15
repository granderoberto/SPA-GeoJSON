import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import NilMapPage from './pages/NilMapPage';
import NearbyFontanellePage from './pages/NearbyFontanellePage';
import NilStatsPage from './pages/NilStatsPage';
import NilChoroplethPage from './pages/NilChoroplethPage';
import AppNav from './components/AppNav';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <a className="skip-link" href="#main-content">
        Vai al contenuto principale
      </a>
      <AppNav />
      <main id="main-content" className="app-main" tabIndex="-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nil-map" element={<NilMapPage />} />
          <Route path="/nil-stats" element={<NilStatsPage />} />
          <Route path="/nil-choropleth" element={<NilChoroplethPage />} />
          <Route path="/nearby-map" element={<NearbyFontanellePage />} />
          {/* Aggiungere qui le rotte future:
              <Route path="/mappa" element={<MappaFontanelle />} />
              <Route path="/nil" element={<ListaNil />} />
          */}
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;
