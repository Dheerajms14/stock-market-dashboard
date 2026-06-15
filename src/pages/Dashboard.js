import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";
import { MARKET_INDICES, GLOBAL_INDICES, SECTOR_DATA, FALLBACK_NEWS } from "../services/api";
import { fetchNewsSentiment, searchSymbol } from "../services/api";
import StockCard from "../components/StockCard";
import StockDetail from "../components/StockDetail";
import ApiStatus from "../components/ApiStatus";
import "./Dashboard.css";

const MarketIndexCard = ({ idx }) => {
  const isUp = idx.change >= 0;
  return (
    <div className={`idx-card ${isUp ? "idx-up" : "idx-down"}`}>
      <div className="idx-name">{idx.name}</div>
      <div className="idx-value">{idx.value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
      <div className={`idx-change ${isUp ? "up" : "down"}`}>
        {isUp ? "▲" : "▼"} {Math.abs(idx.change).toFixed(2)} ({Math.abs(idx.changePercent).toFixed(2)}%)
      </div>
      <div className="idx-range">
        <span className="down">{idx.low.toLocaleString()}</span>
        <div className="idx-range-bar">
          <div className="idx-range-fill" style={{ width: `${((idx.value - idx.low) / (idx.high - idx.low)) * 100}%` }}></div>
        </div>
        <span className="up">{idx.high.toLocaleString()}</span>
      </div>
    </div>
  );
};

const GlobalIndexCard = ({ idx }) => {
  const isUp = idx.change >= 0;
  return (
    <div className="global-idx-card">
      <div className="global-idx-name">{idx.name}</div>
      <div className="global-idx-value">{idx.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}</div>
      <div className={`global-idx-change ${isUp ? "up" : "down"}`}>{isUp ? "▲" : "▼"} {Math.abs(idx.changePercent).toFixed(2)}%</div>
    </div>
  );
};

const SectorHeatmap = () => (
  <div className="sector-grid">
    {SECTOR_DATA.map(sector => {
      const isUp = sector.change >= 0;
      const intensity = Math.min(Math.abs(sector.change) / 3, 1);
      return (
        <div key={sector.name} className="sector-tile" style={{
          background: isUp ? `rgba(0, 224, 150, ${0.08 + intensity * 0.18})` : `rgba(255, 61, 87, ${0.08 + intensity * 0.18})`,
          borderColor: isUp ? `rgba(0, 224, 150, ${0.2 + intensity * 0.3})` : `rgba(255, 61, 87, ${0.2 + intensity * 0.3})`,
        }}>
          <div className="sector-tile-name">{sector.name}</div>
          <div className={`sector-tile-change ${isUp ? "up" : "down"}`}>{isUp ? "+" : ""}{sector.change.toFixed(2)}%</div>
        </div>
      );
    })}
  </div>
);

const TopMovers = ({ stocks, onSelect }) => {
  const [tab, setTab] = useState("gainers");
  const sorted = useMemo(() =>
    [...stocks].sort((a, b) => tab === "gainers" ? b.changePercent - a.changePercent : a.changePercent - b.changePercent).slice(0, 5),
  [stocks, tab]);
  return (
    <div>
      <div className="tab-nav" style={{ marginBottom: 14 }}>
        <button className={`tab-btn ${tab === "gainers" ? "active" : ""}`} onClick={() => setTab("gainers")}>🟢 Gainers</button>
        <button className={`tab-btn ${tab === "losers" ? "active" : ""}`} onClick={() => setTab("losers")}>🔴 Losers</button>
      </div>
      <div className="movers-list">
        {sorted.map((s, i) => {
          const isUp = s.changePercent >= 0;
          return (
            <div key={s.symbol} className="mover-row" onClick={() => onSelect(s)}>
              <div className="mover-rank">{i + 1}</div>
              <div className="mover-info">
                <span className="mover-symbol">{s.symbol}</span>
                <span className="mover-name">{s.name}</span>
              </div>
              <div className="mover-right">
                <span className="mover-price">₹{Number(s.price).toLocaleString()}</span>
                <span className={`mover-change ${isUp ? "up" : "down"}`}>{isUp ? "+" : ""}{s.changePercent.toFixed(2)}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const NewsPreview = ({ onGoNews }) => {
  const [news] = useState(FALLBACK_NEWS);
  return (
    <div className="news-preview-list">
      {news.slice(0, 4).map(item => (
        <div key={item.id} className="news-preview-item">
          <div className="news-preview-top">
            <span className={`badge badge-${item.sentiment === "positive" ? "green" : item.sentiment === "negative" ? "red" : "yellow"}`}>
              {item.sentiment === "positive" ? "🟢" : item.sentiment === "negative" ? "🔴" : "🟡"} {item.sentiment}
            </span>
            <span className="news-preview-cat">{item.category}</span>
            <span className="news-preview-time">{item.time}</span>
          </div>
          <p className="news-preview-headline">{item.headline}</p>
          <div className="news-preview-source">{item.source}</div>
        </div>
      ))}
      <button className="btn btn-secondary" onClick={onGoNews} style={{ width: "100%", marginTop: 4 }}>View All News →</button>
    </div>
  );
};

const Dashboard = ({ setActivePage }) => {
  const { liveStocks } = useApp();
  const [search, setSearch] = useState("");
  const [selectedStock, setSelectedStock] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [sectorFilter, setSectorFilter] = useState("All");
  const [apiStatus] = useState("idle");

  const sectors = ["All", ...new Set(liveStocks.map(s => s.sector))];

  const filteredStocks = useMemo(() =>
    sectorFilter === "All" ? liveStocks : liveStocks.filter(s => s.sector === sectorFilter),
  [liveStocks, sectorFilter]);

  let searchTimeout = null;
  const handleSearch = async (val) => {
    setSearch(val);
    clearTimeout(searchTimeout);
    if (val.length < 2) { setSuggestions([]); return; }

    // First show local matches instantly
    const q = val.toUpperCase();
    const local = liveStocks.filter(s => s.symbol.includes(q) || s.name.toUpperCase().includes(q)).slice(0, 4);
    setSuggestions(local);

    // Then try API search after short delay
    searchTimeout = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const apiResults = await searchSymbol(val);
        if (apiResults.length > 0) {
          // Merge: local matches first, then API-only results
          const localSyms = local.map(s => s.symbol);
          const apiOnly = apiResults
            .filter(r => !localSyms.includes(r.symbol))
            .slice(0, 3)
            .map(r => ({ symbol: r.symbol, name: r.name, price: "–", change: 0, changePercent: 0, sector: r.type }));
          setSuggestions([...local, ...apiOnly]);
        }
      } catch { /* keep local results */ }
      finally { setSearchLoading(false); }
    }, 600);
  };

  const handleSelect = (stock) => {
    setSelectedStock(stock);
    setSearch("");
    setSuggestions([]);
  };

  return (
    <div className="dashboard-page animate-fade">
      <ApiStatus status={apiStatus} />
      <div className="page-container">
        {/* HERO */}
        <div className="dashboard-hero">
          <div className="hero-text">
            <h1 className="hero-title"><span className="hero-gradient">Indian Stock Market</span> Dashboard</h1>
            <p className="hero-sub">Real-time prices via Alpha Vantage API · Track · Analyse · Invest</p>
          </div>
          <div className="hero-search-wrapper">
            <div className="hero-search">
              <span className="search-icon">{searchLoading ? "⟳" : "🔍"}</span>
              <input className="input hero-search-input" type="text" placeholder="Search symbol, name or sector..." value={search} onChange={e => handleSearch(e.target.value)} autoComplete="off" />
              {search && <button className="search-clear" onClick={() => { setSearch(""); setSuggestions([]); }}>✕</button>}
            </div>
            {suggestions.length > 0 && (
              <div className="search-suggestions">
                {suggestions.map(s => (
                  <div key={s.symbol} className="search-suggestion-item" onClick={() => handleSelect(s)}>
                    <div className="ssi-left">
                      <span className="ssi-symbol">{s.symbol}</span>
                      <span className="ssi-name">{s.name}</span>
                    </div>
                    <div className="ssi-right">
                      <span className="ssi-price">{s.price !== "–" ? `₹${Number(s.price).toLocaleString()}` : "Search API"}</span>
                      {s.changePercent !== 0 && <span className={`ssi-change ${s.changePercent >= 0 ? "up" : "down"}`}>{s.changePercent >= 0 ? "+" : ""}{s.changePercent.toFixed(2)}%</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* MARKET INDICES */}
        <section>
          <h2 className="section-title">🇮🇳 Market Overview</h2>
          <div className="indices-grid">
            {MARKET_INDICES.map(idx => <MarketIndexCard key={idx.name} idx={idx} />)}
          </div>
        </section>

        {/* GLOBAL MARKETS */}
        <section>
          <h2 className="section-title">🌍 Global Markets</h2>
          <div className="global-indices-grid">
            {GLOBAL_INDICES.map(idx => <GlobalIndexCard key={idx.name} idx={idx} />)}
          </div>
        </section>

        {/* MAIN GRID */}
        <div className="dashboard-main-grid">
          <div className="dashboard-left">
            <div className="card">
              <h2 className="section-title">Top Movers</h2>
              <TopMovers stocks={liveStocks} onSelect={setSelectedStock} />
            </div>
            <div className="card">
              <h2 className="section-title">Sector Performance</h2>
              <SectorHeatmap />
            </div>
          </div>
          <div className="dashboard-right">
            <div className="card">
              <h2 className="section-title">Market News</h2>
              <NewsPreview onGoNews={() => setActivePage("news")} />
            </div>
          </div>
        </div>

        {/* ALL STOCKS */}
        <section>
          <div className="stocks-section-header">
            <h2 className="section-title">All Stocks</h2>
            <span className="stocks-count">{filteredStocks.length} stocks</span>
          </div>
          <div className="sector-filter-row">
            {sectors.map(s => (
              <button key={s} className={`sector-filter-btn ${sectorFilter === s ? "active" : ""}`} onClick={() => setSectorFilter(s)}>{s}</button>
            ))}
          </div>
          <div className="stock-cards-grid">
            {filteredStocks.map(s => <StockCard key={s.symbol} stock={s} onClick={() => setSelectedStock(s)} />)}
          </div>
        </section>
      </div>

      {selectedStock && <StockDetail stock={selectedStock} onClose={() => setSelectedStock(null)} />}
    </div>
  );
};

export default Dashboard;
