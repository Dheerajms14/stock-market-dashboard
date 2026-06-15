// ============================================================
//  StockIQ — API Service
//  Uses Alpha Vantage (free tier: 25 calls/day, 5 calls/min)
//  Get your FREE key at: https://www.alphavantage.co/support/#api-key
//
//  HOW TO USE YOUR OWN KEY:
//  1. Visit https://www.alphavantage.co/support/#api-key
//  2. Fill the short form — key is emailed instantly (free)
//  3. Open the .env file in the project root
//  4. Replace "demo" with your key:
//     REACT_APP_ALPHA_VANTAGE_KEY=YOUR_KEY_HERE
//  5. Restart the dev server: npm start
// ============================================================

const AV_KEY = process.env.REACT_APP_ALPHA_VANTAGE_KEY || "demo";
const AV_BASE = "https://www.alphavantage.co/query";

// Indian stocks need .BSE or .NS suffix for Alpha Vantage
// NSE suffix (.NS) works better for most Indian stocks
const toAVSymbol = (symbol) => `${symbol}.BSE`;

// ── CACHE helpers (reduces API calls, respects free tier) ──
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const cache = {};

const getCached = (key) => {
  const entry = cache[key];
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) { delete cache[key]; return null; }
  return entry.data;
};
const setCache = (key, data) => { cache[key] = { data, ts: Date.now() }; };

// ── FETCH wrapper with error handling ──
const avFetch = async (params) => {
  const url = new URL(AV_BASE);
  url.searchParams.set("apikey", AV_KEY);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const cacheKey = url.toString();
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  // Alpha Vantage rate-limit message
  if (data["Note"] || data["Information"]) {
    throw new Error("API_RATE_LIMIT");
  }
  if (data["Error Message"]) {
    throw new Error("SYMBOL_NOT_FOUND");
  }

  setCache(cacheKey, data);
  return data;
};

// ── 1. GLOBAL QUOTE — current price for one symbol ──
export const fetchQuote = async (symbol) => {
  const data = await avFetch({
    function: "GLOBAL_QUOTE",
    symbol: toAVSymbol(symbol),
  });
  const q = data["Global Quote"];
  if (!q || !q["05. price"]) throw new Error("NO_DATA");
  return {
    symbol,
    price: parseFloat(q["05. price"]),
    open: parseFloat(q["02. open"]),
    high: parseFloat(q["03. high"]),
    low: parseFloat(q["04. low"]),
    previousClose: parseFloat(q["08. previous close"]),
    change: parseFloat(q["09. change"]),
    changePercent: parseFloat(q["10. change percent"].replace("%", "")),
    volume: parseInt(q["06. volume"]),
    latestTradingDay: q["07. latest trading day"],
  };
};

// ── 2. COMPANY OVERVIEW — name, sector, PE, EPS, market cap etc. ──
export const fetchOverview = async (symbol) => {
  const data = await avFetch({
    function: "OVERVIEW",
    symbol: toAVSymbol(symbol),
  });
  if (!data["Symbol"]) throw new Error("NO_DATA");
  return {
    symbol,
    name: data["Name"] || symbol,
    sector: data["Sector"] || "Unknown",
    industry: data["Industry"] || "",
    description: data["Description"] || "",
    marketCap: data["MarketCapitalization"]
      ? formatMarketCap(parseInt(data["MarketCapitalization"]))
      : "N/A",
    pe: parseFloat(data["PERatio"]) || null,
    eps: parseFloat(data["EPS"]) || null,
    week52High: parseFloat(data["52WeekHigh"]) || null,
    week52Low: parseFloat(data["52WeekLow"]) || null,
    dividendYield: parseFloat(data["DividendYield"]) || null,
    beta: parseFloat(data["Beta"]) || null,
    analystTarget: parseFloat(data["AnalystTargetPrice"]) || null,
  };
};

// ── 3. DAILY TIME SERIES — historical prices for charts ──
export const fetchDailyPrices = async (symbol, outputsize = "compact") => {
  const data = await avFetch({
    function: "TIME_SERIES_DAILY",
    symbol: toAVSymbol(symbol),
    outputsize, // compact = 100 days, full = 20 years
  });
  const series = data["Time Series (Daily)"];
  if (!series) throw new Error("NO_DATA");
  const entries = Object.entries(series)
    .sort(([a], [b]) => new Date(a) - new Date(b))
    .map(([date, v]) => ({
      date,
      open: parseFloat(v["1. open"]),
      high: parseFloat(v["2. high"]),
      low: parseFloat(v["3. low"]),
      close: parseFloat(v["4. close"]),
      volume: parseInt(v["5. volume"]),
    }));
  return entries;
};

// ── 4. INTRADAY — 5-min bars for 1D chart ──
export const fetchIntraday = async (symbol) => {
  const data = await avFetch({
    function: "TIME_SERIES_INTRADAY",
    symbol: toAVSymbol(symbol),
    interval: "5min",
    outputsize: "compact",
  });
  const series = data["Time Series (5min)"];
  if (!series) throw new Error("NO_DATA");
  return Object.entries(series)
    .sort(([a], [b]) => new Date(a) - new Date(b))
    .map(([time, v]) => ({
      time: time.split(" ")[1].slice(0, 5),
      close: parseFloat(v["4. close"]),
    }));
};

// ── 5. NEWS SENTIMENT — from Alpha Vantage News API ──
export const fetchNewsSentiment = async (symbols = []) => {
  const tickers = symbols.map(toAVSymbol).join(",");
  const data = await avFetch({
    function: "NEWS_SENTIMENT",
    tickers,
    limit: "20",
  });
  const feed = data["feed"];
  if (!feed) throw new Error("NO_DATA");
  return feed.map((item) => ({
    id: item.url,
    headline: item.title,
    summary: item.summary,
    source: item.source,
    url: item.url,
    time: formatTimeAgo(item.time_published),
    sentiment: mapSentiment(item.overall_sentiment_label),
    sentimentScore: item.overall_sentiment_score,
    relatedStocks: (item.ticker_sentiment || []).map(t => t.ticker.replace(".BSE", "")),
    category: item.category_within_source || "General",
    bannerImage: item.banner_image,
  }));
};

// ── 6. SYMBOL SEARCH — autocomplete ──
export const searchSymbol = async (keywords) => {
  const data = await avFetch({
    function: "SYMBOL_SEARCH",
    keywords,
  });
  const matches = data["bestMatches"] || [];
  return matches
    .filter(m => m["4. region"] === "India" || m["1. symbol"].includes(".BSE") || m["1. symbol"].includes(".NS"))
    .slice(0, 8)
    .map(m => ({
      symbol: m["1. symbol"].replace(".BSE", "").replace(".NS", ""),
      name: m["2. name"],
      type: m["3. type"],
      region: m["4. region"],
      currency: m["8. currency"],
    }));
};

// ── HELPERS ──
const formatMarketCap = (cap) => {
  if (cap >= 1e12) return `${(cap / 1e12).toFixed(1)}T`;
  if (cap >= 1e9) return `${(cap / 1e9).toFixed(1)}B`;
  if (cap >= 1e7) return `${(cap / 1e7).toFixed(1)}Cr`;
  return cap.toString();
};

const formatTimeAgo = (ts) => {
  if (!ts) return "";
  // ts format: 20240116T120000
  const year = ts.slice(0, 4), month = ts.slice(4, 6), day = ts.slice(6, 8);
  const hour = ts.slice(9, 11), min = ts.slice(11, 13);
  const date = new Date(`${year}-${month}-${day}T${hour}:${min}:00`);
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

const mapSentiment = (label) => {
  if (!label) return "neutral";
  const l = label.toLowerCase();
  if (l.includes("bullish") || l.includes("positive") || l === "somewhat-bullish") return "positive";
  if (l.includes("bearish") || l.includes("negative") || l === "somewhat-bearish") return "negative";
  return "neutral";
};

// ── FALLBACK DATA (used when API limit hit or offline) ──
// This keeps the app working even on the free tier (25 calls/day)
export const FALLBACK_STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy", open: 2600, high: 2650, low: 2590, price: 2620, previousClose: 2595, change: 25, changePercent: 0.96, volume: 20547832, marketCap: "17.5L Cr", pe: 28.5, eps: 92.1, week52High: 3028, week52Low: 2220, latestTradingDay: "2024-11-16", description: "Largest Indian conglomerate with operations in petrochemicals, refining, oil, telecom (Jio) and retail." },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", open: 3500, high: 3550, low: 3480, price: 3520, previousClose: 3490, change: 30, changePercent: 0.86, volume: 15234567, marketCap: "12.8L Cr", pe: 31.2, eps: 112.8, week52High: 4255, week52Low: 3311, latestTradingDay: "2024-11-16", description: "India's largest IT services company serving Fortune 500 companies globally." },
  { symbol: "INFY", name: "Infosys Limited", sector: "IT", open: 1450, high: 1470, low: 1440, price: 1460, previousClose: 1445, change: 15, changePercent: 1.04, volume: 18765432, marketCap: "6.1L Cr", pe: 27.4, eps: 53.3, week52High: 1832, week52Low: 1352, latestTradingDay: "2024-11-16", description: "Global leader in next-generation digital services and consulting." },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking", open: 1580, high: 1600, low: 1570, price: 1590, previousClose: 1601, change: -11, changePercent: -0.69, volume: 22456789, marketCap: "12.1L Cr", pe: 19.8, eps: 80.3, week52High: 1794, week52Low: 1363, latestTradingDay: "2024-11-16", description: "India's largest private sector bank by assets." },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking", open: 900, high: 920, low: 890, price: 910, previousClose: 888, change: 22, changePercent: 2.48, volume: 30123456, marketCap: "6.4L Cr", pe: 18.2, eps: 50.0, week52High: 1080, week52Low: 799, latestTradingDay: "2024-11-16", description: "India's second largest private bank with diversified financial products." },
  { symbol: "SBIN", name: "State Bank of India", sector: "Banking", open: 580, high: 600, low: 570, price: 590, previousClose: 612, change: -22, changePercent: -3.59, volume: 25345678, marketCap: "5.3L Cr", pe: 9.1, eps: 64.8, week52High: 912, week52Low: 543, latestTradingDay: "2024-11-16", description: "India's largest public sector bank." },
  { symbol: "BAJAJFIN", name: "Bajaj Finance", sector: "Finance", open: 7500, high: 7600, low: 7400, price: 7550, previousClose: 7425, change: 125, changePercent: 1.68, volume: 12234567, marketCap: "4.6L Cr", pe: 36.1, eps: 209.1, week52High: 8190, week52Low: 6187, latestTradingDay: "2024-11-16", description: "India's most diversified NBFC." },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Banking", open: 940, high: 960, low: 930, price: 950, previousClose: 938, change: 12, changePercent: 1.28, volume: 18345678, marketCap: "2.9L Cr", pe: 14.3, eps: 66.4, week52High: 1239, week52Low: 886, latestTradingDay: "2024-11-16", description: "Third largest private sector bank in India." },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Infrastructure", open: 2200, high: 2250, low: 2180, price: 2230, previousClose: 2198, change: 32, changePercent: 1.46, volume: 14123456, marketCap: "3.1L Cr", pe: 33.2, eps: 67.2, week52High: 3963, week52Low: 2000, latestTradingDay: "2024-11-16", description: "India's largest construction conglomerate." },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Auto", open: 9400, high: 9500, low: 9300, price: 9450, previousClose: 9280, change: 170, changePercent: 1.83, volume: 10234567, marketCap: "2.9L Cr", pe: 26.0, eps: 363.5, week52High: 13680, week52Low: 9055, latestTradingDay: "2024-11-16", description: "India's largest passenger car manufacturer." },
  { symbol: "ITC", name: "ITC Limited", sector: "FMCG", open: 450, high: 460, low: 445, price: 455, previousClose: 462, change: -7, changePercent: -1.52, volume: 23456789, marketCap: "5.7L Cr", pe: 27.6, eps: 16.5, week52High: 528, week52Low: 395, latestTradingDay: "2024-11-16", description: "Diversified conglomerate with FMCG, hotels, paperboards." },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", open: 2500, high: 2550, low: 2480, price: 2520, previousClose: 2505, change: 15, changePercent: 0.60, volume: 19345678, marketCap: "5.9L Cr", pe: 56.2, eps: 44.8, week52High: 3035, week52Low: 2172, latestTradingDay: "2024-11-16", description: "India's largest FMCG company." },
  { symbol: "WIPRO", name: "Wipro Limited", sector: "IT", open: 420, high: 430, low: 415, price: 425, previousClose: 435, change: -10, changePercent: -2.30, volume: 23456789, marketCap: "2.2L Cr", pe: 20.1, eps: 21.1, week52High: 566, week52Low: 395, latestTradingDay: "2024-11-16", description: "Global IT, consulting and business process services." },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma", open: 980, high: 1000, low: 970, price: 990, previousClose: 975, change: 15, changePercent: 1.54, volume: 15345678, marketCap: "2.4L Cr", pe: 35.2, eps: 28.1, week52High: 1960, week52Low: 925, latestTradingDay: "2024-11-16", description: "India's largest pharma company." },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", open: 780, high: 800, low: 770, price: 790, previousClose: 776, change: 14, changePercent: 1.80, volume: 20345678, marketCap: "4.7L Cr", pe: 52.1, eps: 15.2, week52High: 1779, week52Low: 738, latestTradingDay: "2024-11-16", description: "India's second largest telecom company." },
  { symbol: "NTPC", name: "NTPC Limited", sector: "Energy", open: 190, high: 195, low: 185, price: 192, previousClose: 188, change: 4, changePercent: 2.13, volume: 30123456, marketCap: "1.9L Cr", pe: 12.8, eps: 15.0, week52High: 448, week52Low: 177, latestTradingDay: "2024-11-16", description: "India's largest power utility." },
  { symbol: "ONGC", name: "ONGC", sector: "Energy", open: 180, high: 185, low: 175, price: 182, previousClose: 190, change: -8, changePercent: -4.21, volume: 26345678, marketCap: "2.3L Cr", pe: 7.2, eps: 25.3, week52High: 345, week52Low: 159, latestTradingDay: "2024-11-16", description: "India's largest oil and gas company." },
  { symbol: "HCLTECH", name: "HCL Technologies", sector: "IT", open: 1150, high: 1180, low: 1130, price: 1160, previousClose: 1145, change: 15, changePercent: 1.31, volume: 15456789, marketCap: "3.2L Cr", pe: 25.7, eps: 45.1, week52High: 1921, week52Low: 1096, latestTradingDay: "2024-11-16", description: "Global technology company." },
  { symbol: "TECHM", name: "Tech Mahindra", sector: "IT", open: 1200, high: 1250, low: 1180, price: 1220, previousClose: 1198, change: 22, changePercent: 1.84, volume: 14345678, marketCap: "1.2L Cr", pe: 34.1, eps: 35.8, week52High: 1809, week52Low: 1090, latestTradingDay: "2024-11-16", description: "IT services and solutions, Mahindra Group." },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Banking", open: 1900, high: 1920, low: 1880, price: 1910, previousClose: 1895, change: 15, changePercent: 0.79, volume: 17234567, marketCap: "3.8L Cr", pe: 21.6, eps: 88.4, week52High: 1953, week52Low: 1544, latestTradingDay: "2024-11-16", description: "India's fourth largest private sector bank." },
];

export const FALLBACK_NEWS = [
  { id: 1, headline: "Reliance Industries Q3 results beat estimates; net profit up 12% YoY", summary: "Reliance Industries reported strong Q3 results with consolidated net profit rising 12% year-on-year, driven by robust performance in Jio and Retail segments.", source: "Economic Times", time: "2 hours ago", sentiment: "positive", relatedStocks: ["RELIANCE"], category: "Earnings", url: "#" },
  { id: 2, headline: "RBI keeps repo rate unchanged at 6.5%; maintains withdrawal stance", summary: "The Reserve Bank of India's monetary policy committee voted unanimously to hold the benchmark repo rate at 6.5%.", source: "Business Standard", time: "4 hours ago", sentiment: "neutral", relatedStocks: ["HDFCBANK", "SBIN"], category: "Macro", url: "#" },
  { id: 3, headline: "TCS wins $500M deal from European financial services major", summary: "Tata Consultancy Services has won a significant multi-year deal from a leading European financial services company.", source: "Mint", time: "6 hours ago", sentiment: "positive", relatedStocks: ["TCS"], category: "Deal Win", url: "#" },
  { id: 4, headline: "ONGC Q3 profit slumps 73% on inventory losses, weak gas prices", summary: "Oil and Natural Gas Corporation reported a sharp decline in quarterly profits.", source: "NDTV Profit", time: "7 hours ago", sentiment: "negative", relatedStocks: ["ONGC"], category: "Earnings", url: "#" },
  { id: 5, headline: "Nifty IT index hits new 52-week high on strong US tech demand", summary: "The Nifty IT index surged to a new 52-week high, led by TCS, Infosys and HCL Technologies.", source: "MoneyControl", time: "9 hours ago", sentiment: "positive", relatedStocks: ["INFY", "TCS", "HCLTECH"], category: "Sector", url: "#" },
  { id: 6, headline: "Sensex surges 800 points; Nifty breaches 24,500 on FII buying", summary: "Indian equity markets witnessed a strong rally with FIIs turning net buyers.", source: "ET Markets", time: "Today", sentiment: "positive", relatedStocks: [], category: "Market", url: "#" },
  { id: 7, headline: "Sun Pharma receives USFDA approval for generic cancer drug", summary: "Sun Pharmaceutical receives final approval from US FDA for generic cancer treatment.", source: "Pharma Biz", time: "Yesterday", sentiment: "positive", relatedStocks: ["SUNPHARMA"], category: "Regulatory", url: "#" },
  { id: 8, headline: "HDFC Bank Q3 net profit rises 2% to ₹16,736 crore; NIM contracts", summary: "HDFC Bank reported modest growth with NIM contraction due to higher funding costs.", source: "Moneycontrol", time: "2 days ago", sentiment: "neutral", relatedStocks: ["HDFCBANK"], category: "Earnings", url: "#" },
];

export const MARKET_INDICES = [
  { name: "NIFTY 50", value: 24356.70, change: 312.45, changePercent: 1.30, high: 24412.50, low: 24100.20 },
  { name: "SENSEX", value: 80456.89, change: 1034.78, changePercent: 1.30, high: 80610.20, low: 79521.60 },
  { name: "BANK NIFTY", value: 51234.50, change: -210.30, changePercent: -0.41, high: 51580.90, low: 51001.40 },
  { name: "NIFTY IT", value: 38912.80, change: 743.20, changePercent: 1.94, high: 39001.60, low: 38200.50 },
  { name: "NIFTY MID50", value: 14823.40, change: 186.70, changePercent: 1.27, high: 14890.30, low: 14650.10 },
  { name: "INDIA VIX", value: 14.32, change: -0.48, changePercent: -3.24, high: 14.89, low: 14.11 },
];

export const GLOBAL_INDICES = [
  { name: "NASDAQ", value: 18234.56, change: 145.32, changePercent: 0.80 },
  { name: "DOW JONES", value: 38765.43, change: -89.21, changePercent: -0.23 },
  { name: "S&P 500", value: 5123.45, change: 22.34, changePercent: 0.44 },
  { name: "HANG SENG", value: 17234.56, change: -234.56, changePercent: -1.34 },
  { name: "NIKKEI 225", value: 38456.78, change: 312.45, changePercent: 0.82 },
  { name: "FTSE 100", value: 7823.45, change: 45.67, changePercent: 0.59 },
];

export const SECTOR_DATA = [
  { name: "IT", change: 1.94 },
  { name: "Banking", change: 0.85 },
  { name: "Energy", change: -1.20 },
  { name: "Auto", change: 1.83 },
  { name: "Pharma", change: 1.25 },
  { name: "FMCG", change: -0.45 },
  { name: "Finance", change: 1.30 },
  { name: "Telecom", change: 1.80 },
  { name: "Infrastructure", change: 0.75 },
];
