import React from "react";
import { MARKET_INDICES } from "../services/api";
import { useApp } from "../context/AppContext";
import "./MarketTicker.css";

const TickerItem = ({ label, value, changePercent, isIndex }) => {
  const isUp = changePercent >= 0;
  return (
    <span className="ticker-item">
      <span className="ticker-symbol">{label}</span>
      <span className="ticker-price">
        {isIndex ? value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : `₹${Number(value).toFixed(2)}`}
      </span>
      <span className={`ticker-change ${isUp ? "up" : "down"}`}>
        {isUp ? "▲" : "▼"} {Math.abs(changePercent).toFixed(2)}%
      </span>
    </span>
  );
};

const MarketTicker = () => {
  const { liveStocks } = useApp();
  const topStocks = liveStocks.slice(0, 14);

  const items = [
    ...MARKET_INDICES.map(idx => (
      <TickerItem key={idx.name} label={idx.name} value={idx.value} changePercent={idx.changePercent} isIndex />
    )),
    ...topStocks.map(s => (
      <TickerItem key={s.symbol} label={s.symbol} value={s.price} changePercent={s.changePercent} />
    )),
  ];

  return (
    <div className="market-ticker">
      <div className="ticker-label">
        <span className="ticker-live-dot"></span>LIVE
      </div>
      <div className="ticker-track-wrapper">
        <div className="ticker-track">
          <div className="ticker-inner">{items}{items}</div>
        </div>
      </div>
    </div>
  );
};

export default MarketTicker;
