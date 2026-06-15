import { useState, useEffect, useCallback } from "react";
import { fetchDailyPrices, fetchIntraday } from "../services/api";

const generateFallbackPrices = (basePrice, days, volatility = 0.015) => {
  const prices = [];
  let price = basePrice * (1 - Math.random() * 0.12);
  for (let i = 0; i < days; i++) {
    const change = price * volatility * (Math.random() - 0.48);
    price = Math.max(price + change, basePrice * 0.6);
    prices.push(parseFloat(price.toFixed(2)));
  }
  prices[prices.length - 1] = basePrice;
  return prices;
};

const generateFallbackLabels = (days) => {
  const labels = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    if (days <= 30) labels.push(d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }));
    else labels.push(d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }));
  }
  return labels;
};

export const useChartData = (symbol, basePrice, period = "1M") => {
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  const periodMap = { "1D": 1, "1W": 7, "1M": 30, "3M": 90, "1Y": 365 };
  const days = periodMap[period] || 30;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let labels, prices;

      if (period === "1D") {
        const intraday = await fetchIntraday(symbol);
        labels = intraday.map(d => d.time);
        prices = intraday.map(d => d.close);
        setIsLive(true);
      } else {
        const daily = await fetchDailyPrices(symbol, days > 100 ? "full" : "compact");
        const slice = daily.slice(-days);
        labels = slice.map(d => {
          const date = new Date(d.date);
          if (days <= 30) return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
          return date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
        });
        prices = slice.map(d => d.close);
        setIsLive(true);
      }

      setChartData({ labels, prices });
    } catch {
      // Fallback to simulated data
      const volatilityMap = { "1D": 0.003, "1W": 0.008, "1M": 0.012, "3M": 0.015, "1Y": 0.018 };
      const prices = generateFallbackPrices(basePrice, days, volatilityMap[period] || 0.012);
      const labels = generateFallbackLabels(days);
      const minLen = Math.min(prices.length, labels.length);
      setChartData({ labels: labels.slice(0, minLen), prices: prices.slice(0, minLen) });
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, [symbol, basePrice, period, days]);

  useEffect(() => { load(); }, [load]);
  return { chartData, loading, isLive };
};
