import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { FALLBACK_STOCKS } from "../services/api";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [watchlist, setWatchlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem("watchlist")) || []; }
    catch { return []; }
  });
  const [portfolio, setPortfolio] = useState(() => {
    try { return JSON.parse(localStorage.getItem("portfolio")) || { cash: 1000000, holdings: [] }; }
    catch { return { cash: 1000000, holdings: [] }; }
  });
  const [alerts, setAlerts] = useState(() => {
    try { return JSON.parse(localStorage.getItem("alerts")) || []; }
    catch { return []; }
  });
  const [triggeredAlerts, setTriggeredAlerts] = useState([]);
  // Live stock prices updated from API
  const [liveStocks, setLiveStocks] = useState(FALLBACK_STOCKS);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => { localStorage.setItem("watchlist", JSON.stringify(watchlist)); }, [watchlist]);
  useEffect(() => { localStorage.setItem("portfolio", JSON.stringify(portfolio)); }, [portfolio]);
  useEffect(() => { localStorage.setItem("alerts", JSON.stringify(alerts)); }, [alerts]);

  // Check alerts against live stock prices
  useEffect(() => {
    const fired = [];
    alerts.forEach(alert => {
      const stock = liveStocks.find(s => s.symbol === alert.symbol);
      if (!stock) return;
      if (alert.type === "above" && stock.price >= alert.price) fired.push({ ...alert, currentPrice: stock.price });
      if (alert.type === "below" && stock.price <= alert.price) fired.push({ ...alert, currentPrice: stock.price });
    });
    if (fired.length > 0) setTriggeredAlerts(fired);
  }, [alerts, liveStocks]);

  const toggleTheme = () => setTheme(t => t === "dark" ? "light" : "dark");
  const toggleWatchlist = useCallback((symbol) => {
    setWatchlist(prev => prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol]);
  }, []);

  const updateLiveStock = useCallback((stockData) => {
    setLiveStocks(prev => prev.map(s => s.symbol === stockData.symbol ? { ...s, ...stockData } : s));
  }, []);

  const getStockBySymbol = useCallback((symbol) => {
    return liveStocks.find(s => s.symbol === symbol) || FALLBACK_STOCKS.find(s => s.symbol === symbol);
  }, [liveStocks]);

  const buyStock = useCallback((symbol, quantity) => {
    const stock = liveStocks.find(s => s.symbol === symbol);
    if (!stock) return { success: false, message: "Stock not found" };
    const cost = stock.price * quantity;
    if (portfolio.cash < cost) return { success: false, message: "Insufficient funds" };
    setPortfolio(prev => {
      const existingIdx = prev.holdings.findIndex(h => h.symbol === symbol);
      let newHoldings = [...prev.holdings];
      if (existingIdx >= 0) {
        const existing = newHoldings[existingIdx];
        const totalQty = existing.quantity + quantity;
        const avgPrice = (existing.avgPrice * existing.quantity + stock.price * quantity) / totalQty;
        newHoldings[existingIdx] = { ...existing, quantity: totalQty, avgPrice };
      } else {
        newHoldings.push({ symbol, name: stock.name, quantity, avgPrice: stock.price, buyDate: new Date().toLocaleDateString() });
      }
      return { cash: prev.cash - cost, holdings: newHoldings };
    });
    return { success: true, message: `Bought ${quantity} shares of ${symbol}` };
  }, [liveStocks, portfolio.cash]);

  const sellStock = useCallback((symbol, quantity) => {
    const stock = liveStocks.find(s => s.symbol === symbol);
    if (!stock) return { success: false, message: "Stock not found" };
    const holding = portfolio.holdings.find(h => h.symbol === symbol);
    if (!holding || holding.quantity < quantity) return { success: false, message: "Insufficient shares" };
    setPortfolio(prev => ({
      cash: prev.cash + stock.price * quantity,
      holdings: prev.holdings.map(h => h.symbol !== symbol ? h : { ...h, quantity: h.quantity - quantity }).filter(h => h.quantity > 0),
    }));
    return { success: true, message: `Sold ${quantity} shares of ${symbol}` };
  }, [liveStocks, portfolio.holdings]);

  const addAlert = useCallback((symbol, type, price) => {
    setAlerts(prev => [...prev, { id: Date.now(), symbol, type, price: parseFloat(price), active: true }]);
  }, []);

  const removeAlert = useCallback((id) => setAlerts(prev => prev.filter(a => a.id !== id)), []);
  const dismissTriggeredAlert = useCallback((id) => setTriggeredAlerts(prev => prev.filter(a => a.id !== id)), []);

  const getPortfolioValue = useCallback(() =>
    portfolio.holdings.reduce((total, h) => {
      const stock = liveStocks.find(s => s.symbol === h.symbol);
      return total + (stock ? stock.price * h.quantity : 0);
    }, 0), [portfolio.holdings, liveStocks]);

  const getPortfolioInvested = useCallback(() =>
    portfolio.holdings.reduce((total, h) => total + h.avgPrice * h.quantity, 0),
  [portfolio.holdings]);

  return (
    <AppContext.Provider value={{
      theme, toggleTheme,
      watchlist, toggleWatchlist,
      portfolio, buyStock, sellStock, getPortfolioValue, getPortfolioInvested,
      alerts, addAlert, removeAlert, triggeredAlerts, dismissTriggeredAlert,
      liveStocks, updateLiveStock, getStockBySymbol,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
