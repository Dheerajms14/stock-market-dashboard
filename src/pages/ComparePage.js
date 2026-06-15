import React, { useState, useMemo } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Tooltip, Legend, Filler
} from "chart.js";
import { Line } from "react-chartjs-2";
import { useApp } from "../context/AppContext";
import { useChartData } from "../hooks/useChartData";
import "./ComparePage.css";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const COLORS = [
  { border: "rgba(0, 212, 170, 1)", bg: "rgba(0, 212, 170, 0.08)" },
  { border: "rgba(61, 123, 255, 1)", bg: "rgba(61, 123, 255, 0.08)" },
  { border: "rgba(255, 184, 0, 1)", bg: "rgba(255, 184, 0, 0.08)" },
  { border: "rgba(168, 85, 247, 1)", bg: "rgba(168, 85, 247, 0.08)" },
];

const PERIODS = ["1W", "1M", "3M", "1Y"];

const METRICS = [
  { key: "price", label: "LTP", format: v => `₹${Number(v).toLocaleString()}` },
  { key: "changePercent", label: "Day Change", format: v => `${v >= 0 ? "+" : ""}${Number(v).toFixed(2)}%`, colorize: true },
  { key: "marketCap", label: "Market Cap", format: v => v || "N/A" },
  { key: "pe", label: "P/E Ratio", format: v => v || "N/A" },
  { key: "eps", label: "EPS", format: v => v ? `₹${v}` : "N/A" },
  { key: "volume", label: "Volume", format: v => `${(Number(v) / 1e6).toFixed(2)}M` },
  { key: "week52High", label: "52W High", format: v => v ? `₹${Number(v).toLocaleString()}` : "N/A" },
  { key: "week52Low", label: "52W Low", format: v => v ? `₹${Number(v).toLocaleString()}` : "N/A" },
  { key: "open", label: "Open", format: v => `₹${Number(v).toLocaleString()}` },
  { key: "high", label: "Day High", format: v => `₹${Number(v).toLocaleString()}` },
  { key: "low", label: "Day Low", format: v => `₹${Number(v).toLocaleString()}` },
  { key: "sector", label: "Sector", format: v => v || "N/A" },
];

// Single stock chart data component
const StockChartLine = ({ stock, period, colorIdx }) => {
  const { chartData } = useChartData(stock.symbol, stock.price, period);
  if (!chartData) return null;
  return { ...chartData, stock, colorIdx };
};

const StockSearchInput = ({ value, onChange, placeholder, stocks }) => {
  const [sugg, setSugg] = useState([]);

  const handleChange = (v) => {
    onChange(v);
    if (v.length > 0) {
      const q = v.toUpperCase();
      setSugg(stocks.filter(s => s.symbol.includes(q) || s.name.toUpperCase().includes(q)).slice(0, 5));
    } else setSugg([]);
  };

  return (
    <div className="compare-search-wrap">
      <input
        className="input"
        value={value}
        onChange={e => handleChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {sugg.length > 0 && (
        <div className="compare-suggestions">
          {sugg.map(s => (
            <div key={s.symbol} className="compare-suggestion-item" onClick={() => { onChange(s.symbol); setSugg([]); }}>
              <span className="csi-symbol">{s.symbol}</span>
              <span className="csi-name">{s.name}</span>
              <span className="csi-price">₹{Number(s.price).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Combined chart for multiple stocks (normalized % change)
const CompareChart = ({ stocks, period }) => {
  const chart1 = useChartData(stocks[0]?.symbol, stocks[0]?.price, period);
  const chart2 = useChartData(stocks[1]?.symbol, stocks[1]?.price, period);

  const chartDatasets = useMemo(() => {
    const allCharts = [chart1, chart2].filter((c, i) => stocks[i] && c.chartData);
    if (allCharts.length === 0) return null;

    const labels = allCharts[0].chartData.labels;

    return {
      labels,
      datasets: allCharts.map((c, i) => {
        const prices = c.chartData.prices;
        const base = prices[0];
        const normalized = prices.map(p => parseFloat(((p - base) / base * 100).toFixed(2)));
        const color = COLORS[i % COLORS.length];
        return {
          label: stocks[i].symbol,
          data: normalized,
          borderColor: color.border,
          borderWidth: 2,
          backgroundColor: color.bg,
          fill: false,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: color.border,
        };
      }),
    };
  }, [chart1.chartData, chart2.chartData, stocks]);

  if (!chartDatasets) return <div className="chart-loading-text">📈 Loading chart...</div>;

  const options = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: true, labels: { color: "#8899B4", font: { size: 12 }, boxWidth: 12, padding: 16 } },
      tooltip: {
        backgroundColor: "rgba(14, 24, 40, 0.95)", borderColor: "rgba(255,255,255,0.1)", borderWidth: 1,
        titleColor: "#8899B4", bodyColor: "#E8EDF5", padding: 10,
        callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y >= 0 ? "+" : ""}${ctx.parsed.y}%` },
      },
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: "#3D4E68", font: { size: 10 }, maxTicksLimit: 8, maxRotation: 0 } },
      y: { position: "right", grid: { color: "rgba(255,255,255,0.04)" }, border: { display: false }, ticks: { color: "#3D4E68", font: { size: 10 }, callback: v => `${v >= 0 ? "+" : ""}${v}%` } },
    },
  };

  return <Line data={chartDatasets} options={options} />;
};

const ComparePage = () => {
  const { liveStocks } = useApp();
  const [inputs, setInputs] = useState(["TCS", "INFY"]);
  const [symbols, setSymbols] = useState(["TCS", "INFY"]);
  const [period, setPeriod] = useState("1M");

  const selectedStocks = useMemo(() =>
    symbols.map(sym => liveStocks.find(s => s.symbol === sym)).filter(Boolean),
  [symbols, liveStocks]);

  const handleApply = () => {
    const valid = inputs.filter(v => liveStocks.find(s => s.symbol === v));
    if (valid.length >= 1) setSymbols(valid);
  };

  return (
    <div className="page-container animate-fade">
      <h1 className="section-title" style={{ fontSize: "1.5rem" }}>⚖️ Compare Stocks</h1>

      {/* INPUT ROW */}
      <div className="compare-inputs-card card">
        <div className="compare-inputs-row">
          {[0, 1].map(i => (
            <div key={i} className="compare-input-wrap">
              <label className="compare-input-label" style={{ color: COLORS[i].border }}>
                Stock {i + 1}
              </label>
              <StockSearchInput
                value={inputs[i]}
                onChange={v => setInputs(prev => { const next = [...prev]; next[i] = v.toUpperCase(); return next; })}
                placeholder={i === 0 ? "e.g. TCS" : "e.g. INFY"}
                stocks={liveStocks}
              />
            </div>
          ))}
          <div className="compare-apply-wrap">
            <label className="compare-input-label">&nbsp;</label>
            <button className="btn btn-primary" onClick={handleApply} style={{ height: 42 }}>
              Compare →
            </button>
          </div>
        </div>
      </div>

      {selectedStocks.length > 0 && (
        <>
          {/* CHART */}
          <div className="card compare-chart-card">
            <div className="compare-chart-header">
              <h2 className="section-title" style={{ marginBottom: 0 }}>
                Price Performance (% Change)
              </h2>
              <div className="tab-nav">
                {PERIODS.map(p => (
                  <button key={p} className={`tab-btn ${period === p ? "active" : ""}`} onClick={() => setPeriod(p)}>{p}</button>
                ))}
              </div>
            </div>
            <div style={{ height: 300, marginTop: 16 }}>
              <CompareChart stocks={selectedStocks} period={period} />
            </div>
          </div>

          {/* COMPARISON TABLE */}
          <div className="card">
            <h2 className="section-title">Side-by-Side Comparison</h2>
            <div className="compare-table">
              <div
                className="compare-table-header"
                style={{ gridTemplateColumns: `180px ${selectedStocks.map(() => "1fr").join(" ")}` }}
              >
                <div className="compare-th">Metric</div>
                {selectedStocks.map((s, i) => (
                  <div key={s.symbol} className="compare-th compare-stock-th" style={{ color: COLORS[i % COLORS.length].border }}>
                    <div className="compare-th-symbol">{s.symbol}</div>
                    <div className="compare-th-name">{s.name}</div>
                  </div>
                ))}
              </div>

              {METRICS.map(metric => (
                <div
                  key={metric.key}
                  className="compare-table-row"
                  style={{ gridTemplateColumns: `180px ${selectedStocks.map(() => "1fr").join(" ")}` }}
                >
                  <div className="compare-td compare-metric-label">{metric.label}</div>
                  {selectedStocks.map(s => {
                    const val = s[metric.key];
                    const formatted = metric.format(val);
                    let colorClass = "";
                    if (metric.colorize) colorClass = val >= 0 ? "up" : "down";
                    return (
                      <div key={s.symbol} className={`compare-td ${colorClass}`}>
                        {formatted}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ComparePage;
