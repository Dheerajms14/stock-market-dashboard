# 📈 StockIQ — Indian Stock Market Dashboard

A full-featured React stock market dashboard with **real-time data** from the Alpha Vantage API.

---

## 🔑 How to Get Your FREE API Key

### Step 1 — Get Alpha Vantage Key (FREE)
1. Visit 👉 **https://www.alphavantage.co/support/#api-key**
2. Fill in your name and email
3. Your API key is shown **instantly** on screen (also emailed)
4. Free tier: **25 API calls/day**, 5 calls/minute

### Step 2 — Add Key to Project
Open the `.env` file in the project root and replace `demo`:

```env
REACT_APP_ALPHA_VANTAGE_KEY=YOUR_KEY_HERE
```

Example:
```env
REACT_APP_ALPHA_VANTAGE_KEY=A1B2C3D4E5F6G7H8
```

### Step 3 — Restart the Server
```bash
npm start
```

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Add your API key to .env (see above)

# 3. Start the development server
npm start

# App opens at http://localhost:3000
```

---

## 📦 What the API Powers

| Feature | API Used | Endpoint |
|---------|----------|----------|
| Live stock price | Alpha Vantage | `GLOBAL_QUOTE` |
| Company info (PE, EPS, market cap) | Alpha Vantage | `OVERVIEW` |
| Price charts (1D to 1Y) | Alpha Vantage | `TIME_SERIES_DAILY` / `TIME_SERIES_INTRADAY` |
| News + Sentiment analysis | Alpha Vantage | `NEWS_SENTIMENT` |
| Symbol search/autocomplete | Alpha Vantage | `SYMBOL_SEARCH` |

---

## ⚠️ Free Tier Limits & Smart Caching

The app is built to work **within free tier limits**:

- **25 calls/day** — app caches responses for 5 minutes, so refreshing doesn't waste calls
- **5 calls/minute** — when loading multiple stocks, calls are staggered with 12s delays  
- **Fallback data** — if rate limit is hit, the app gracefully shows cached/fallback data with a banner
- **Demo key** — works for testing but returns only sample data (not real Indian stocks)

### Getting More Calls (Optional)
| Plan | Price | Calls/day |
|------|-------|-----------|
| Free | ₹0 | 25/day |
| Premium | $50/month | Unlimited |
| Premium+ | $120/month | Unlimited + real-time |

For a college project, the **free tier is sufficient** — real prices are shown for the first 5 stocks you search, rest use fallback data.

---

## 🗂️ Project Structure

```
src/
├── services/
│   └── api.js           ← All Alpha Vantage API calls + fallback data
├── hooks/
│   ├── useStockData.js  ← Hook: fetch live quote + overview for one stock
│   └── useChartData.js  ← Hook: fetch historical prices for charts
├── context/
│   └── AppContext.js    ← Global state: theme, watchlist, portfolio, alerts
├── components/
│   ├── Navbar.js
│   ├── MarketTicker.js  ← Live scrolling price ticker
│   ├── StockCard.js     ← Stock grid card
│   ├── StockChart.js    ← Chart.js line chart (live or simulated)
│   ├── StockDetail.js   ← Full modal: chart + trade + alerts
│   └── ApiStatus.js     ← Banner showing API status
└── pages/
    ├── Dashboard.js     ← Main page with market overview
    ├── WatchlistPage.js ← Starred stocks
    ├── PortfolioPage.js ← Holdings + P&L
    ├── NewsPage.js      ← News sentiment (live from API)
    ├── AlertsPage.js    ← Price alerts
    └── ComparePage.js   ← Side-by-side stock comparison
```

---

## ✨ Features

- 📊 **Live Stock Prices** — Real prices from Alpha Vantage API
- 📈 **Interactive Charts** — 1D / 1W / 1M / 3M / 1Y with live or simulated data
- 📰 **News + Sentiment** — Bullish/Bearish/Neutral analysis via API
- ⭐ **Watchlist** — Save favourite stocks (localStorage)
- 💼 **Portfolio Simulator** — Buy/sell virtual stocks, track P&L
- 🔔 **Price Alerts** — Get notified when stocks cross your target
- ⚖️ **Stock Comparison** — Compare 2 stocks side by side with chart
- 🌙 **Dark / Light Mode** — Persisted in localStorage
- 📱 **Fully Responsive** — Works on mobile, tablet, desktop
- 🤖 **AI Signal** — Rule-based Buy/Hold/Sell recommendation
- 🌍 **Global Markets** — NASDAQ, DOW, S&P 500, Nikkei, FTSE

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| React.js | Frontend UI |
| Chart.js + react-chartjs-2 | Stock price charts |
| Alpha Vantage API | Real-time stock data |
| CSS Variables | Dark/light theming |
| localStorage | Watchlist, portfolio, alerts persistence |

---

## 👥 Team

Built as a 5-member React group project.
