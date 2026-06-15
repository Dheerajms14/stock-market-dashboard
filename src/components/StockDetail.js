import React, { useState, useMemo, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { fetchQuote, fetchOverview } from "../services/api";
import StockChart from "./StockChart";
import "./StockDetail.css";

const AISignal = ({ stock }) => {
  const score = useMemo(() => {
    let s = 50;
    if (stock.changePercent > 1) s += 15;
    else if (stock.changePercent < -1) s -= 15;
    if (stock.price > stock.open) s += 10;
    if (stock.pe && stock.pe < 20) s += 10;
    if (stock.pe && stock.pe > 50) s -= 10;
    if (stock.analystTarget && stock.analystTarget > stock.price) s += 10;
    return Math.max(10, Math.min(90, s));
  }, [stock]);

  const label = score >= 70 ? "Strong Buy" : score >= 55 ? "Buy" : score >= 45 ? "Hold" : score >= 30 ? "Sell" : "Strong Sell";
  const color = score >= 70 ? "var(--green)" : score >= 55 ? "var(--accent-primary)" : score >= 45 ? "var(--yellow)" : "var(--red)";

  return (
    <div className="ai-signal-box">
      <div className="ai-signal-label">🤖 AI Signal</div>
      <div className="ai-signal-value" style={{ color }}>{label}</div>
      <div className="ai-signal-bar-bg">
        <div className="ai-signal-bar" style={{ width: `${score}%`, background: color }}></div>
      </div>
      <div className="ai-signal-desc">Based on price trend, PE ratio, analyst target and momentum</div>
      {stock.analystTarget && (
        <div className="ai-analyst-target">
          Analyst Target: <strong>₹{Number(stock.analystTarget).toLocaleString()}</strong>
          {stock.analystTarget > stock.price
            ? <span className="up"> ▲ {(((stock.analystTarget - stock.price) / stock.price) * 100).toFixed(1)}% upside</span>
            : <span className="down"> ▼ {(((stock.price - stock.analystTarget) / stock.price) * 100).toFixed(1)}% downside</span>
          }
        </div>
      )}
    </div>
  );
};

const StockDetail = ({ stock: initialStock, onClose }) => {
  const { watchlist, toggleWatchlist, buyStock, sellStock, portfolio, addAlert, updateLiveStock } = useApp();
  const [stock, setStock] = useState(initialStock);
  const [liveLoading, setLiveLoading] = useState(false);
  const [qty, setQty] = useState(1);
  const [alertPrice, setAlertPrice] = useState(initialStock.price);
  const [alertType, setAlertType] = useState("above");
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("overview");

  // Fetch fresh data when modal opens
  useEffect(() => {
    const load = async () => {
      setLiveLoading(true);
      try {
        const [quote, overview] = await Promise.allSettled([
          fetchQuote(initialStock.symbol),
          fetchOverview(initialStock.symbol),
        ]);
        const updated = {
          ...initialStock,
          ...(overview.status === "fulfilled" ? overview.value : {}),
          ...(quote.status === "fulfilled" ? quote.value : {}),
        };
        setStock(updated);
        updateLiveStock(updated);
      } catch {
        // Keep initial stock data on error
      } finally {
        setLiveLoading(false);
      }
    };
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStock.symbol]);

  const isWatched = watchlist.includes(stock.symbol);
  const holding = portfolio.holdings.find(h => h.symbol === stock.symbol);

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleBuy = () => { const r = buyStock(stock.symbol, parseInt(qty)); showToast(r.message, r.success ? "success" : "error"); };
  const handleSell = () => { const r = sellStock(stock.symbol, parseInt(qty)); showToast(r.message, r.success ? "success" : "error"); };
  const handleAlert = () => { addAlert(stock.symbol, alertType, alertPrice); showToast(`Alert set: ${stock.symbol} ${alertType} ₹${alertPrice}`); };

  const pnl = holding ? (stock.price - holding.avgPrice) * holding.quantity : 0;
  const pnlPct = holding ? ((stock.price - holding.avgPrice) / holding.avgPrice * 100).toFixed(2) : 0;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal stock-detail-modal">
        <div className="modal-header">
          <div className="sdm-title">
            <div>
              <h2 className="sdm-stock-name">
                {stock.name}
                {liveLoading && <span className="sdm-live-spinner">⟳</span>}
              </h2>
              <div className="sdm-meta">
                <span className="sdm-symbol">{stock.symbol}</span>
                <span className="badge badge-blue">{stock.sector}</span>
                {stock.industry && <span className="badge badge-purple">{stock.industry}</span>}
                <span className="badge badge-teal">NSE/BSE</span>
              </div>
            </div>
            <div className="sdm-price-block">
              <div className="sdm-current-price">₹{Number(stock.price).toLocaleString("en-IN")}</div>
              <div className={`sdm-price-change ${stock.change >= 0 ? "up" : "down"}`}>
                {stock.change >= 0 ? "▲" : "▼"} ₹{Math.abs(stock.change).toFixed(2)} ({Math.abs(stock.changePercent).toFixed(2)}%)
              </div>
            </div>
          </div>
          <div className="sdm-header-actions">
            <button className={`btn ${isWatched ? "btn-secondary" : "btn-ghost"}`} onClick={() => toggleWatchlist(stock.symbol)}>
              {isWatched ? "⭐ Watching" : "☆ Watch"}
            </button>
            <button className="btn-icon" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="sdm-tabs">
          {["overview", "trade", "alerts"].map(t => (
            <button key={t} className={`tab-btn ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {t === "overview" ? "📊 Overview" : t === "trade" ? "💹 Trade" : "🔔 Alerts"}
            </button>
          ))}
        </div>

        <div className="modal-body">
          {tab === "overview" && (
            <div className="sdm-overview animate-fade">
              <StockChart stock={stock} height={260} />
              <div className="sdm-stats-grid">
                <div className="sdm-stat"><span className="sdm-stat-label">Open</span><span className="sdm-stat-value">₹{Number(stock.open).toLocaleString()}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">High</span><span className="sdm-stat-value up">₹{Number(stock.high).toLocaleString()}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">Low</span><span className="sdm-stat-value down">₹{Number(stock.low).toLocaleString()}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">Prev Close</span><span className="sdm-stat-value">₹{Number(stock.previousClose).toLocaleString()}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">Volume</span><span className="sdm-stat-value">{(Number(stock.volume) / 1e6).toFixed(2)}M</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">Market Cap</span><span className="sdm-stat-value">{stock.marketCap}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">P/E Ratio</span><span className="sdm-stat-value">{stock.pe || "N/A"}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">EPS</span><span className="sdm-stat-value">{stock.eps ? `₹${stock.eps}` : "N/A"}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">52W High</span><span className="sdm-stat-value up">₹{Number(stock.week52High)?.toLocaleString()}</span></div>
                <div className="sdm-stat"><span className="sdm-stat-label">52W Low</span><span className="sdm-stat-value down">₹{Number(stock.week52Low)?.toLocaleString()}</span></div>
              </div>

              {stock.week52High && stock.week52Low && (
                <div className="sdm-52w">
                  <div className="sdm-52w-labels">
                    <span className="down">₹{Number(stock.week52Low).toLocaleString()} <small>52W Low</small></span>
                    <span className="up">₹{Number(stock.week52High).toLocaleString()} <small>52W High</small></span>
                  </div>
                  <div className="sdm-52w-bar">
                    <div className="sdm-52w-fill" style={{ left: 0, width: `${((stock.price - stock.week52Low) / (stock.week52High - stock.week52Low)) * 100}%` }}></div>
                    <div className="sdm-52w-dot" style={{ left: `${((stock.price - stock.week52Low) / (stock.week52High - stock.week52Low)) * 100}%` }}></div>
                  </div>
                </div>
              )}

              {holding && (
                <div className="sdm-holding-box">
                  <div className="sdm-holding-title">📦 Your Position</div>
                  <div className="sdm-holding-row">
                    <span>{holding.quantity} shares @ ₹{holding.avgPrice.toFixed(2)}</span>
                    <span className={pnl >= 0 ? "up" : "down"}>{pnl >= 0 ? "+" : ""}₹{pnl.toFixed(2)} ({pnlPct}%)</span>
                  </div>
                </div>
              )}

              <AISignal stock={stock} />

              {stock.description && (
                <div className="sdm-description">
                  <div className="sdm-desc-title">About {stock.name}</div>
                  <p>{stock.description}</p>
                </div>
              )}
            </div>
          )}

          {tab === "trade" && (
            <div className="sdm-trade animate-fade">
              <div className="sdm-trade-info">
                <div className="sdm-trade-row"><span>Available Cash</span><span className="up">₹{portfolio.cash.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span></div>
                {holding && <div className="sdm-trade-row"><span>Holdings</span><span>{holding.quantity} shares (Avg ₹{holding.avgPrice.toFixed(0)})</span></div>}
                <div className="sdm-trade-row"><span>LTP</span><span className="sdm-ltp">₹{Number(stock.price).toLocaleString()}</span></div>
              </div>
              <div className="sdm-qty-row">
                <label className="sdm-label">Quantity</label>
                <div className="sdm-qty-controls">
                  <button className="btn-icon" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                  <input type="number" min="1" value={qty} onChange={e => setQty(Math.max(1, parseInt(e.target.value) || 1))} className="input sdm-qty-input" />
                  <button className="btn-icon" onClick={() => setQty(q => q + 1)}>+</button>
                </div>
              </div>
              <div className="sdm-order-summary">
                <div className="sdm-trade-row"><span>Order Value</span><span className="sdm-ltp">₹{(stock.price * qty).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span></div>
              </div>
              <div className="sdm-trade-btns">
                <button className="btn sdm-btn-buy" onClick={handleBuy}>📈 BUY {qty} Shares</button>
                <button className="btn sdm-btn-sell" onClick={handleSell} disabled={!holding || holding.quantity < qty}>📉 SELL {qty} Shares</button>
              </div>
              {toast && <div className={`sdm-toast ${toast.type}`}>{toast.type === "success" ? "✓" : "✗"} {toast.msg}</div>}
            </div>
          )}

          {tab === "alerts" && (
            <div className="sdm-alerts animate-fade">
              <div className="sdm-alert-form">
                <h4>Set Price Alert for {stock.symbol}</h4>
                <div className="sdm-alert-row">
                  <select className="input" value={alertType} onChange={e => setAlertType(e.target.value)}>
                    <option value="above">Price rises above</option>
                    <option value="below">Price falls below</option>
                  </select>
                  <input type="number" className="input" value={alertPrice} onChange={e => setAlertPrice(e.target.value)} placeholder="Target price" />
                </div>
                <button className="btn btn-primary" onClick={handleAlert} style={{ width: "100%" }}>🔔 Set Alert</button>
              </div>
              {toast && <div className={`sdm-toast ${toast.type}`}>{toast.type === "success" ? "✓" : "✗"} {toast.msg}</div>}
              <div className="sdm-alert-hint">Current Price: <strong>₹{Number(stock.price).toLocaleString()}</strong></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockDetail;
