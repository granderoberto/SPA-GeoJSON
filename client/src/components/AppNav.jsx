import React from 'react';
import { NavLink } from 'react-router-dom';

function AppNav() {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <NavLink to="/" className="app-brand" aria-label="Vai alla Home">
          Fontanelle Milano
        </NavLink>

        <nav className="app-nav" aria-label="Navigazione principale">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? 'app-nav-link app-nav-link-active' : 'app-nav-link'
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/nil-map"
            className={({ isActive }) =>
              isActive ? 'app-nav-link app-nav-link-active' : 'app-nav-link'
            }
          >
            NIL su mappa
          </NavLink>
          <NavLink
            to="/nil-stats"
            className={({ isActive }) =>
              isActive ? 'app-nav-link app-nav-link-active' : 'app-nav-link'
            }
          >
            Tabella NIL
          </NavLink>
          <NavLink
            to="/nil-choropleth"
            className={({ isActive }) =>
              isActive ? 'app-nav-link app-nav-link-active' : 'app-nav-link'
            }
          >
            Choropleth NIL
          </NavLink>
          <NavLink
            to="/nearby-map"
            className={({ isActive }) =>
              isActive ? 'app-nav-link app-nav-link-active' : 'app-nav-link'
            }
          >
            Ricerca su mappa
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default AppNav;