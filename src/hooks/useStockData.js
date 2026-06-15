import { useState, useEffect, useCallback } from "react";
import { fetchQuote, fetchOverview, FALLBACK_STOCKS } from "../services/api";

// Merges live quote data with fallback static data
export const useStockData = (symbol) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [source, setSource] = useState("api"); // "api" | "fallback"

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const fallback = FALLBACK_STOCKS.find(s => s.symbol === symbol);
    try {
      const [quote, overview] = await Promise.allSettled([
        fetchQuote(symbol),
        fetchOverview(symbol),
      ]);

      const quoteData = quote.status === "fulfilled" ? quote.value : null;
      const overviewData = overview.status === "fulfilled" ? overview.value : null;

      if (!quoteData && !overviewData) throw new Error("NO_DATA");

      setData({
        ...(fallback || {}),
        ...(overviewData || {}),
        ...(quoteData || {}),
        symbol,
      });
      setSource("api");
    } catch (err) {
      if (fallback) {
        setData(fallback);
        setSource("fallback");
        if (err.message === "API_RATE_LIMIT") {
          setError("rate_limit");
        }
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, source, refetch: load };
};

// Fetch multiple stocks (batched with delay to respect rate limits)
export const useMultipleStocks = (symbols, enabled = true) => {
  const [stocks, setStocks] = useState(FALLBACK_STOCKS.filter(s => symbols.includes(s.symbol)));
  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState("idle"); // "idle"|"loading"|"success"|"rate_limited"|"error"

  const loadAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setApiStatus("loading");

    const results = [...FALLBACK_STOCKS.filter(s => symbols.includes(s.symbol))];
    let rateLimited = false;

    // Only fetch first 5 to stay within free tier limits
    // The rest use fallback data
    const toFetch = symbols.slice(0, 5);

    for (let i = 0; i < toFetch.length; i++) {
      const sym = toFetch[i];
      try {
        const quote = await fetchQuote(sym);
        const idx = results.findIndex(r => r.symbol === sym);
        if (idx >= 0) {
          results[idx] = { ...results[idx], ...quote };
        }
        // Delay between calls: 12s between each to stay under 5/min
        if (i < toFetch.length - 1) await sleep(12000);
      } catch (err) {
        if (err.message === "API_RATE_LIMIT") {
          rateLimited = true;
          break;
        }
      }
    }

    setStocks(results);
    setApiStatus(rateLimited ? "rate_limited" : "success");
    setLoading(false);
  }, [symbols, enabled]);

  useEffect(() => { loadAll(); }, [loadAll]);
  return { stocks, loading, apiStatus, refetch: loadAll };
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
