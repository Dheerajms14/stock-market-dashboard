import React, { useState, useEffect, useMemo } from "react";
import { fetchNewsSentiment, FALLBACK_NEWS } from "../services/api";
import "./NewsPage.css";

const SentimentBadge = ({ sentiment }) => {
  const map = {
    positive: ["badge-green", "🟢 Positive"],
    negative: ["badge-red", "🔴 Negative"],
    neutral: ["badge-yellow", "🟡 Neutral"],
  };
  const [cls, label] = map[sentiment] || ["badge-yellow", "🟡 Neutral"];
  return <span className={`badge ${cls}`}>{label}</span>;
};

const NewsPage = () => {
  const [news, setNews] = useState(FALLBACK_NEWS);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Fetch news for top Indian stocks
        const liveNews = await fetchNewsSentiment(["RELIANCE.BSE", "TCS.BSE", "INFY.BSE", "HDFCBANK.BSE"]);
        if (liveNews && liveNews.length > 0) {
          setNews(liveNews);
          setIsLive(true);
        }
      } catch {
        // Keep fallback news
        setIsLive(false);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const categories = ["All", ...new Set(news.map(n => n.category).filter(Boolean))];

  const filtered = useMemo(() => {
    return news.filter(item => {
      const matchSentiment = filter === "all" || item.sentiment === filter;
      const matchCategory = categoryFilter === "All" || item.category === categoryFilter;
      const matchSearch = !search ||
        item.headline.toLowerCase().includes(search.toLowerCase()) ||
        (item.source && item.source.toLowerCase().includes(search.toLowerCase()));
      return matchSentiment && matchCategory && matchSearch;
    });
  }, [news, filter, categoryFilter, search]);

  const positiveCount = news.filter(n => n.sentiment === "positive").length;
  const negativeCount = news.filter(n => n.sentiment === "negative").length;
  const neutralCount = news.filter(n => n.sentiment === "neutral").length;

  return (
    <div className="page-container animate-fade">
      {/* HEADER */}
      <div className="news-header">
        <div>
          <h1 className="section-title" style={{ fontSize: "1.5rem", marginBottom: 4 }}>
            📰 Market News
          </h1>
          <div className="news-data-source">
            {loading ? (
              <span className="news-loading-badge">⟳ Fetching live news...</span>
            ) : isLive ? (
              <span className="news-live-badge">🟢 Live — Alpha Vantage News Sentiment API</span>
            ) : (
              <span className="news-fallback-badge">📋 Showing sample data — add API key for live news</span>
            )}
          </div>
        </div>
        <div className="news-sentiment-summary">
          <div className="nss-item nss-positive">
            <span className="nss-dot"></span>
            <span>{positiveCount} Positive</span>
          </div>
          <div className="nss-item nss-negative">
            <span className="nss-dot"></span>
            <span>{negativeCount} Negative</span>
          </div>
          <div className="nss-item nss-neutral">
            <span className="nss-dot"></span>
            <span>{neutralCount} Neutral</span>
          </div>
        </div>
      </div>

      {/* CONTROLS */}
      <div className="news-controls">
        <div className="news-search-wrap">
          <span>🔍</span>
          <input
            className="input"
            type="text"
            placeholder="Search news..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 8 }}
          />
        </div>
        <div className="tab-nav">
          {["all", "positive", "negative", "neutral"].map(s => (
            <button
              key={s}
              className={`tab-btn ${filter === s ? "active" : ""}`}
              onClick={() => setFilter(s)}
            >
              {s === "all" ? "All" : s === "positive" ? "🟢 Positive" : s === "negative" ? "🔴 Negative" : "🟡 Neutral"}
            </button>
          ))}
        </div>
      </div>

      <div className="news-category-row">
        {categories.map(c => (
          <button
            key={c}
            className={`sector-filter-btn ${categoryFilter === c ? "active" : ""}`}
            onClick={() => setCategoryFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* NEWS GRID */}
      {loading ? (
        <div className="news-skeleton-grid">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="news-skeleton-card">
              <div className="skeleton" style={{ height: 20, width: "40%", marginBottom: 12 }}></div>
              <div className="skeleton" style={{ height: 16, width: "100%", marginBottom: 8 }}></div>
              <div className="skeleton" style={{ height: 16, width: "85%", marginBottom: 8 }}></div>
              <div className="skeleton" style={{ height: 60, width: "100%" }}></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="news-grid">
          {filtered.map((item, idx) => (
            <div key={item.id || idx} className="news-card">
              <div className="news-card-top">
                <SentimentBadge sentiment={item.sentiment} />
                <span className="news-category-tag">{item.category}</span>
                <span className="news-time">{item.time}</span>
              </div>
              <h3 className="news-headline">
                {item.url && item.url !== "#" ? (
                  <a href={item.url} target="_blank" rel="noreferrer" className="news-headline-link">
                    {item.headline}
                  </a>
                ) : item.headline}
              </h3>
              <p className="news-summary">{item.summary}</p>
              {item.relatedStocks && item.relatedStocks.length > 0 && (
                <div className="news-stocks">
                  {item.relatedStocks.slice(0, 4).map(s => (
                    <span key={s} className="news-stock-tag">{s}</span>
                  ))}
                </div>
              )}
              {item.sentimentScore !== undefined && (
                <div className="news-sentiment-bar-wrap">
                  <div className="news-sentiment-bar">
                    <div
                      className={`news-sentiment-fill ${item.sentimentScore >= 0 ? "positive" : "negative"}`}
                      style={{ width: `${Math.abs(item.sentimentScore) * 100}%` }}
                    ></div>
                  </div>
                  <span className="news-sentiment-score">
                    {item.sentimentScore >= 0 ? "+" : ""}{(item.sentimentScore * 100).toFixed(0)}% sentiment
                  </span>
                </div>
              )}
              <div className="news-footer">
                <span className="news-source">📰 {item.source}</span>
                {item.url && item.url !== "#" && (
                  <a href={item.url} target="_blank" rel="noreferrer" className="news-read-more">Read more →</a>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="empty-state" style={{ gridColumn: "1/-1" }}>
              <div className="empty-icon">📰</div>
              <h3>No news found</h3>
              <p>Try adjusting your filters.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NewsPage;
