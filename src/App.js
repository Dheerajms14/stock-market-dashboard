import React, { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import Navbar from "./components/Navbar";
import MarketTicker from "./components/MarketTicker";
import Dashboard from "./pages/Dashboard";
import WatchlistPage from "./pages/WatchlistPage";
import PortfolioPage from "./pages/PortfolioPage";
import NewsPage from "./pages/NewsPage";
import AlertsPage from "./pages/AlertsPage";
import ComparePage from "./pages/ComparePage";
import "./index.css";

const AppInner = () => {
  const [activePage, setActivePage] = useState("dashboard");
  const { triggeredAlerts, dismissTriggeredAlert } = useApp();

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":  return <Dashboard setActivePage={setActivePage} />;
      case "watchlist":  return <WatchlistPage />;
      case "portfolio":  return <PortfolioPage />;
      case "news":       return <NewsPage />;
      case "alerts":     return <AlertsPage />;
      case "compare":    return <ComparePage />;
      default:           return <Dashboard setActivePage={setActivePage} />;
    }
  };

  return (
    <div className="app-wrapper">
      <Navbar activePage={activePage} setActivePage={setActivePage} />
      <MarketTicker />
      <main className="main-content">
        {renderPage()}
      </main>

      {/* Price alert popups */}
      {triggeredAlerts.length > 0 && (
        <div className="alert-popup">
          {triggeredAlerts.map(a => (
            <div key={a.id} className="alert-popup-item">
              <span className="alert-popup-icon">🔔</span>
              <div className="alert-popup-content">
                <div className="alert-popup-title">Price Alert: {a.symbol}</div>
                <div className="alert-popup-body">
                  {a.symbol} is now ₹{Number(a.currentPrice)?.toLocaleString()} ({a.type} ₹{Number(a.price)?.toLocaleString()})
                </div>
              </div>
              <button className="alert-popup-close" onClick={() => dismissTriggeredAlert(a.id)}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}

export default App;
