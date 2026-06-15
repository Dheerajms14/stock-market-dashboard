import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import StockCard from "../components/StockCard";
import StockDetail from "../components/StockDetail";
import "./WatchlistPage.css";

const WatchlistPage = () => {
  const { watchlist, liveStocks } = useApp();
  const [selectedStock, setSelectedStock] = useState(null);

  const watchedStocks = liveStocks.filter(s => watchlist.includes(s.symbol));
  const totalGainers = watchedStocks.filter(s => s.change >= 0).length;
  const totalLosers = watchedStocks.filter(s => s.change < 0).length;

  if (watchlist.length === 0) {
    return (
      <div className="page-container animate-fade">
        <h1 className="section-title" style={{ fontSize: "1.5rem" }}>My Watchlist</h1>
        <div className="empty-state">
          <div className="empty-icon">⭐</div>
          <h3>No stocks in your watchlist</h3>
          <p>Click the ☆ star icon on any stock card to add it here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade">
      <div className="wl-header">
        <h1 className="section-title" style={{ fontSize: "1.5rem", marginBottom: 0 }}>⭐ My Watchlist</h1>
        <div className="wl-summary">
          <span className="badge badge-green">{totalGainers} Gainers</span>
          <span className="badge badge-red">{totalLosers} Losers</span>
          <span className="badge badge-teal">{watchedStocks.length} Total</span>
        </div>
      </div>

      {watchedStocks.length >= 3 && (
        <div className="wl-stats-row">
          {watchedStocks.slice(0, 3).map(s => (
            <div
              key={s.symbol}
              className={`wl-mini-stat ${s.change >= 0 ? "up-bg" : "down-bg"}`}
              onClick={() => setSelectedStock(s)}
              style={{ cursor: "pointer" }}
            >
              <span className="wl-mini-symbol">{s.symbol}</span>
              <span className="wl-mini-price">₹{Number(s.price).toLocaleString()}</span>
              <span className={`wl-mini-change ${s.change >= 0 ? "up" : "down"}`}>
                {s.change >= 0 ? "+" : ""}{s.changePercent.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="stock-cards-grid">
        {watchedStocks.map(s => (
          <StockCard key={s.symbol} stock={s} onClick={() => setSelectedStock(s)} />
        ))}
      </div>

      {selectedStock && (
        <StockDetail stock={selectedStock} onClose={() => setSelectedStock(null)} />
      )}
    </div>
  );
};

export default WatchlistPage;
