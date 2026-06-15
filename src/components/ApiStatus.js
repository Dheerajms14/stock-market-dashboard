import React, { useState } from "react";
import "./ApiStatus.css";

const ApiStatus = ({ status }) => {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  if (status === "rate_limited") {
    return (
      <div className="api-banner api-banner-warn">
        <span className="api-banner-icon">⚠️</span>
        <div className="api-banner-text">
          <strong>Alpha Vantage free tier limit reached (25 calls/day)</strong>
          — showing cached/fallback data. Add your free API key in <code>.env</code> or{" "}
          <a href="https://www.alphavantage.co/support/#api-key" target="_blank" rel="noreferrer">
            get a premium key
          </a>{" "}
          for unlimited calls.
        </div>
        <button className="api-banner-close" onClick={() => setDismissed(true)}>✕</button>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="api-banner api-banner-success">
        <span className="api-banner-icon">✅</span>
        <div className="api-banner-text">Live data from Alpha Vantage API</div>
        <button className="api-banner-close" onClick={() => setDismissed(true)}>✕</button>
      </div>
    );
  }

  return null;
};

export default ApiStatus;
