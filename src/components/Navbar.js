import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import "./Navbar.css";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "watchlist", label: "Watchlist", icon: "⭐" },
  { id: "portfolio", label: "Portfolio", icon: "💼" },
  { id: "compare", label: "Compare", icon: "⚖️" },
  { id: "news", label: "News", icon: "📰" },
  { id: "alerts", label: "Alerts", icon: "🔔" },
];

const Navbar = ({ activePage, setActivePage }) => {
  const { theme, toggleTheme, watchlist, portfolio, alerts } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" onClick={() => setActivePage("dashboard")}>
          <div className="brand-logo">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="16 7 22 7 22 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">StockIQ</span>
            <span className="brand-sub">India Markets</span>
          </div>
        </div>

        <ul className="navbar-links">
          {NAV_ITEMS.map(item => (
            <li key={item.id}>
              <button className={`nav-link ${activePage === item.id ? "active" : ""}`} onClick={() => setActivePage(item.id)}>
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
                {item.id === "watchlist" && watchlist.length > 0 && <span className="nav-badge">{watchlist.length}</span>}
                {item.id === "portfolio" && portfolio.holdings.length > 0 && <span className="nav-badge">{portfolio.holdings.length}</span>}
                {item.id === "alerts" && alerts.length > 0 && <span className="nav-badge alert">{alerts.length}</span>}
              </button>
            </li>
          ))}
        </ul>

        <div className="navbar-actions">
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <div className="market-status">
            <span className="status-dot"></span>
            <span>NSE Live</span>
          </div>
          <button className="hamburger" onClick={() => setMenuOpen(o => !o)}>
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          {NAV_ITEMS.map(item => (
            <button key={item.id} className={`mobile-nav-link ${activePage === item.id ? "active" : ""}`}
              onClick={() => { setActivePage(item.id); setMenuOpen(false); }}>
              <span>{item.icon}</span> {item.label}
              {item.id === "watchlist" && watchlist.length > 0 && <span className="nav-badge">{watchlist.length}</span>}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
