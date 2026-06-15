import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import StockDetail from "../components/StockDetail";
import "./PortfolioPage.css";

const PortfolioPage = () => {
  const { portfolio, getPortfolioValue, getPortfolioInvested, liveStocks } = useApp();
  const [selectedStock, setSelectedStock] = useState(null);

  const totalValue = getPortfolioValue();
  const totalInvested = getPortfolioInvested();
  const totalPnL = totalValue - totalInvested;
  const totalPnLPct = totalInvested > 0 ? ((totalPnL / totalInvested) * 100).toFixed(2) : 0;
  const netWorth = portfolio.cash + totalValue;
  const investedPct = netWorth > 0 ? ((totalValue / netWorth) * 100).toFixed(1) : 0;
  const cashPct = netWorth > 0 ? ((portfolio.cash / netWorth) * 100).toFixed(1) : 0;

  if (portfolio.holdings.length === 0) {
    return (
      <div className="page-container animate-fade">
        <h1 className="section-title" style={{ fontSize: "1.5rem" }}>Portfolio</h1>
        <div className="pf-cash-card">
          <div className="pf-cash-label">Available Cash</div>
          <div className="pf-cash-amount">₹{portfolio.cash.toLocaleString("en-IN")}</div>
          <div className="pf-cash-sub">Use the Trade tab in any stock to start investing</div>
        </div>
        <div className="empty-state">
          <div className="empty-icon">💼</div>
          <h3>No holdings yet</h3>
          <p>Click on any stock and go to the Trade tab to buy shares.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade">
      <h1 className="section-title" style={{ fontSize: "1.5rem" }}>💼 My Portfolio</h1>

      <div className="pf-summary-grid">
        <div className="pf-summary-card">
          <div className="pf-s-label">Net Worth</div>
          <div className="pf-s-value">₹{netWorth.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
          <div className="pf-s-sub">Cash + Investments</div>
        </div>
        <div className="pf-summary-card">
          <div className="pf-s-label">Invested Value</div>
          <div className="pf-s-value">₹{totalValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
          <div className="pf-s-sub">Current market value</div>
        </div>
        <div className="pf-summary-card">
          <div className="pf-s-label">Total P&amp;L</div>
          <div className={`pf-s-value ${totalPnL >= 0 ? "up" : "down"}`}>
            {totalPnL >= 0 ? "+" : ""}₹{totalPnL.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          </div>
          <div className={`pf-s-sub ${totalPnL >= 0 ? "up" : "down"}`}>
            {totalPnLPct >= 0 ? "+" : ""}{totalPnLPct}% overall
          </div>
        </div>
        <div className="pf-summary-card">
          <div className="pf-s-label">Available Cash</div>
          <div className="pf-s-value up">₹{portfolio.cash.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
          <div className="pf-s-sub">{cashPct}% of net worth</div>
        </div>
      </div>

      <div className="pf-allocation card" style={{ marginBottom: 24 }}>
        <div className="pf-alloc-header">
          <span className="section-title" style={{ marginBottom: 0, fontSize: "1rem" }}>Asset Allocation</span>
        </div>
        <div className="pf-alloc-bar">
          <div className="pf-alloc-invested" style={{ width: `${investedPct}%` }}>
            <span>{investedPct}% Invested</span>
          </div>
          <div className="pf-alloc-cash" style={{ width: `${cashPct}%` }}>
            <span>{cashPct}% Cash</span>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Holdings ({portfolio.holdings.length})</h2>
        <div className="pf-holdings-table">
          <div className="pf-table-header">
            <span>Stock</span>
            <span>Qty</span>
            <span>Avg Price</span>
            <span>Current</span>
            <span>Invested</span>
            <span>Current Value</span>
            <span>P&amp;L</span>
          </div>
          {portfolio.holdings.map(h => {
            const stock = liveStocks.find(s => s.symbol === h.symbol);
            if (!stock) return null;
            const currentVal = stock.price * h.quantity;
            const investedVal = h.avgPrice * h.quantity;
            const pnl = currentVal - investedVal;
            const pnlPct = ((pnl / investedVal) * 100).toFixed(2);
            return (
              <div key={h.symbol} className="pf-table-row" onClick={() => setSelectedStock(stock)}>
                <div className="pf-stock-info">
                  <span className="pf-symbol">{h.symbol}</span>
                  <span className="pf-name">{h.name}</span>
                </div>
                <span className="pf-td">{h.quantity}</span>
                <span className="pf-td">₹{h.avgPrice.toFixed(2)}</span>
                <span className="pf-td">₹{Number(stock.price).toLocaleString()}</span>
                <span className="pf-td">₹{investedVal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
                <span className="pf-td">₹{currentVal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
                <div className={`pf-td pf-pnl ${pnl >= 0 ? "up" : "down"}`}>
                  <span>{pnl >= 0 ? "+" : ""}₹{pnl.toFixed(0)}</span>
                  <span className="pf-pnl-pct">({pnlPct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedStock && (
        <StockDetail stock={selectedStock} onClose={() => setSelectedStock(null)} />
      )}
    </div>
  );
};

export default PortfolioPage;
