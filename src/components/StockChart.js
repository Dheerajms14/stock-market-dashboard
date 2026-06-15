import React, { useState } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler
} from "chart.js";
import { Line } from "react-chartjs-2";
import { useChartData } from "../hooks/useChartData";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const PERIODS = ["1D", "1W", "1M", "3M", "1Y"];

const StockChart = ({ stock, height = 280 }) => {
  const [period, setPeriod] = useState("1M");
  const { chartData, loading, isLive } = useChartData(stock.symbol, stock.price, period);

  if (loading || !chartData) {
    return (
      <div className="stock-chart-widget">
        <div className="chart-loading" style={{ height }}>
          <div className="chart-loading-text">📈 Loading chart data...</div>
          <div className="skeleton" style={{ height: height - 40, borderRadius: 8, marginTop: 12 }}></div>
        </div>
      </div>
    );
  }

  const { labels, prices } = chartData;
  const isUp = prices[prices.length - 1] >= prices[0];
  const color = isUp ? "rgba(0, 224, 150, 1)" : "rgba(255, 61, 87, 1)";
  const colorAlpha = isUp ? "rgba(0, 224, 150, 0.12)" : "rgba(255, 61, 87, 0.12)";

  const data = {
    labels,
    datasets: [{
      label: stock.symbol,
      data: prices,
      borderColor: color,
      borderWidth: 2,
      backgroundColor: (ctx) => {
        const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, colorAlpha);
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        return gradient;
      },
      fill: true, tension: 0.4, pointRadius: 0,
      pointHoverRadius: 4, pointHoverBackgroundColor: color,
      pointHoverBorderColor: "#fff", pointHoverBorderWidth: 2,
    }],
  };

  const options = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(14, 24, 40, 0.95)",
        borderColor: "rgba(255,255,255,0.1)", borderWidth: 1,
        titleColor: "#8899B4", bodyColor: "#E8EDF5", padding: 10,
        callbacks: { label: ctx => ` ₹${ctx.parsed.y.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: "#3D4E68", font: { size: 10 }, maxRotation: 0, maxTicksLimit: 8 } },
      y: { position: "right", grid: { color: "rgba(255,255,255,0.04)" }, border: { display: false }, ticks: { color: "#3D4E68", font: { size: 10, family: "'Space Mono', monospace" }, callback: v => `₹${v.toLocaleString("en-IN")}` } },
    },
  };

  const priceChange = prices[prices.length - 1] - prices[0];
  const pctChange = ((priceChange / prices[0]) * 100).toFixed(2);

  return (
    <div className="stock-chart-widget">
      <div className="chart-header">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className={`chart-change-label ${isUp ? "up" : "down"}`}>
            {isUp ? "▲" : "▼"} ₹{Math.abs(priceChange).toFixed(2)} ({pctChange}%) in {period}
          </span>
          {isLive && <span className="chart-live-badge">🟢 Live</span>}
          {!isLive && <span className="chart-sim-badge">📊 Simulated</span>}
        </div>
        <div className="tab-nav">
          {PERIODS.map(p => (
            <button key={p} className={`tab-btn ${period === p ? "active" : ""}`} onClick={() => setPeriod(p)}>{p}</button>
          ))}
        </div>
      </div>
      <div style={{ height }}>
        <Line data={data} options={options} />
      </div>
    </div>
  );
};

export default StockChart;
