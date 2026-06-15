import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import "./AlertsPage.css";

const AlertsPage = () => {
  const { alerts, addAlert, removeAlert, liveStocks } = useApp();
  const [symbol, setSymbol] = useState("");
  const [alertType, setAlertType] = useState("above");
  const [price, setPrice] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSymbolChange = (val) => {
    setSymbol(val.toUpperCase());
    if (val.length > 0) {
      setSuggestions(
        liveStocks
          .filter(s => s.symbol.includes(val.toUpperCase()) || s.name.toUpperCase().includes(val.toUpperCase()))
          .slice(0, 5)
      );
    } else {
      setSuggestions([]);
    }
  };

  const handleAdd = () => {
    if (!symbol || !price) return showToast("Please fill all fields", "error");
    const stock = liveStocks.find(s => s.symbol === symbol);
    if (!stock) return showToast("Stock not found", "error");
    addAlert(symbol, alertType, price);
    showToast(`Alert set for ${symbol}`);
    setSymbol("");
    setPrice("");
    setSuggestions([]);
  };

  const getStock = (sym) => liveStocks.find(s => s.symbol === sym);

  return (
    <div className="page-container animate-fade">
      <h1 className="section-title" style={{ fontSize: "1.5rem" }}>🔔 Price Alerts</h1>

      {/* ADD ALERT FORM */}
      <div className="card alerts-form-card">
        <h3 className="alerts-form-title">Create New Alert</h3>
        <div className="alerts-form-grid">
          <div className="alerts-input-group" style={{ position: "relative" }}>
            <label className="alerts-label">Stock Symbol</label>
            <input
              className="input"
              value={symbol}
              onChange={e => handleSymbolChange(e.target.value)}
              placeholder="e.g. TCS, RELIANCE..."
              autoComplete="off"
            />
            {suggestions.length > 0 && (
              <div className="alerts-suggestions">
                {suggestions.map(s => (
                  <div
                    key={s.symbol}
                    className="alerts-suggestion-item"
                    onClick={() => { setSymbol(s.symbol); setPrice(s.price); setSuggestions([]); }}
                  >
                    <span className="alerts-sug-symbol">{s.symbol}</span>
                    <span className="alerts-sug-name">{s.name}</span>
                    <span className="alerts-sug-price">₹{Number(s.price).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="alerts-input-group">
            <label className="alerts-label">Condition</label>
            <select className="input" value={alertType} onChange={e => setAlertType(e.target.value)}>
              <option value="above">Price rises above ▲</option>
              <option value="below">Price falls below ▼</option>
            </select>
          </div>

          <div className="alerts-input-group">
            <label className="alerts-label">Target Price (₹)</label>
            <input
              className="input"
              type="number"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="Enter target price"
            />
          </div>

          <div className="alerts-input-group">
            <label className="alerts-label">&nbsp;</label>
            <button className="btn btn-primary" onClick={handleAdd} style={{ width: "100%" }}>
              🔔 Set Alert
            </button>
          </div>
        </div>
        {toast && (
          <div className={`sdm-toast ${toast.type}`} style={{ marginTop: 12 }}>
            {toast.type === "success" ? "✓" : "✗"} {toast.msg}
          </div>
        )}
      </div>

      {/* ACTIVE ALERTS */}
      {alerts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔔</div>
          <h3>No alerts set</h3>
          <p>Create price alerts above to get notified when stocks hit your target price.</p>
        </div>
      ) : (
        <div className="card">
          <h2 className="section-title">Active Alerts ({alerts.length})</h2>
          <div className="alerts-list">
            {alerts.map(alert => {
              const stock = getStock(alert.symbol);
              const triggered = stock && (
                alert.type === "above" ? stock.price >= alert.price : stock.price <= alert.price
              );
              return (
                <div key={alert.id} className={`alert-row ${triggered ? "alert-triggered" : ""}`}>
                  <div className="alert-icon">{triggered ? "🔔" : "🔕"}</div>
                  <div className="alert-info">
                    <div className="alert-symbol">{alert.symbol}</div>
                    <div className="alert-condition">
                      {alert.type === "above" ? "▲ Rises above" : "▼ Falls below"} ₹{Number(alert.price).toLocaleString()}
                    </div>
                    {stock && (
                      <div className="alert-current">
                        Current: <span className={stock.change >= 0 ? "up" : "down"}>₹{Number(stock.price).toLocaleString()}</span>
                        {" "}· Gap: <span>{Math.abs(((stock.price - alert.price) / alert.price) * 100).toFixed(2)}%</span>
                      </div>
                    )}
                  </div>
                  <div className="alert-status">
                    {triggered
                      ? <span className="badge badge-green">✓ Triggered</span>
                      : <span className="badge badge-yellow">⏳ Watching</span>
                    }
                  </div>
                  <button
                    className="btn btn-ghost"
                    onClick={() => removeAlert(alert.id)}
                    style={{ fontSize: "0.8rem", padding: "6px 12px" }}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertsPage;
