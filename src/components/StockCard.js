import React from "react";
import { useApp } from "../context/AppContext";
import "./StockCard.css";

const StockCard = ({ stock, onClick }) => {
  const { watchlist, toggleWatchlist } = useApp();
  const isUp = stock.change >= 0;
  const isWatched = watchlist.includes(stock.symbol);

  return (
    <div className="stock-card" onClick={onClick}>
      <div className="sc-header">
        <div className="sc-left">
          <div className="sc-avatar">{stock.symbol.charAt(0)}</div>
          <div>
            <div className="sc-symbol">{stock.symbol}</div>
            <div className="sc-name">{stock.name}</div>
          </div>
        </div>
        <button className={`sc-watch-btn ${isWatched ? "active" : ""}`}
          onClick={e => { e.stopPropagation(); toggleWatchlist(stock.symbol); }}>
          {isWatched ? "⭐" : "☆"}
        </button>
      </div>
      <div className="sc-price-row">
        <span className="sc-price">₹{Number(stock.price).toLocaleString("en-IN")}</span>
        <span className={`sc-change ${isUp ? "up" : "down"}`}>
          {isUp ? "▲" : "▼"} {Math.abs(stock.changePercent).toFixed(2)}%
        </span>
      </div>
      <div className="sc-stats">
        <div className="sc-stat"><span className="sc-stat-label">Open</span><span className="sc-stat-val">₹{Number(stock.open).toLocaleString()}</span></div>
        <div className="sc-stat"><span className="sc-stat-label">High</span><span className="sc-stat-val up">₹{Number(stock.high).toLocaleString()}</span></div>
        <div className="sc-stat"><span className="sc-stat-label">Low</span><span className="sc-stat-val down">₹{Number(stock.low).toLocaleString()}</span></div>
        <div className="sc-stat"><span className="sc-stat-label">Vol</span><span className="sc-stat-val">{(Number(stock.volume) / 1e6).toFixed(1)}M</span></div>
      </div>
      <div className="sc-sector-badge">
        <span className="badge badge-blue">{stock.sector}</span>
        <span className={`sc-change-abs ${isUp ? "up" : "down"}`}>
          {isUp ? "+" : ""}₹{Number(stock.change).toFixed(2)}
        </span>
      </div>
    </div>
  );
};

export default StockCard;
