const CACHE_TTL_MS = 10 * 1000; // 10 seconds

const quoteCache = new Map();

const FALLBACK_QUOTES = {
  AAPL: { price: 228.42, volatility: 0.65 },
  NVDA: { price: 142.18, volatility: 1.75 },
  JPM: { price: 216.84, volatility: 0.52 },
  BAC: { price: 45.26, volatility: 0.34 },
  JNJ: { price: 154.72, volatility: 0.31 },
  PFE: { price: 26.48, volatility: 0.28 },
  XOM: { price: 118.91, volatility: 0.46 },
  CVX: { price: 162.14, volatility: 0.44 },
};

function roundToCents(value) {
  return Math.round(value * 100) / 100;
}

function seededWave(symbol, bucket) {
  const seed = symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const x = bucket * 0.73 + seed * 0.17;
  return Math.sin(x) + Math.cos(x * 0.37) * 0.6 + Math.sin(x * 1.13) * 0.35;
}

function buildFallbackQuote(symbol, previousQuote) {
  const profile = FALLBACK_QUOTES[symbol] || { price: 100, volatility: 0.5 };
  const now = Date.now();
  const bucket = Math.floor(now / 5000);
  const priorPrice = previousQuote?.price ?? profile.price;
  const drift = seededWave(symbol, bucket) * profile.volatility;
  const nextPrice = roundToCents(Math.max(1, priorPrice + drift));
  const change = roundToCents(nextPrice - priorPrice);
  const changePercent = priorPrice > 0 ? roundToCents((change / priorPrice) * 100) : 0;

  return {
    symbol,
    price: nextPrice,
    change,
    changePercent,
    timestamp: now,
    simulated: true,
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

async function fetchFromPrimary(symbol) {
  // Simulate a primary provider (e.g., an internal service or a premium API)
  // For this mock, we'll just fail immediately to trigger the fallback,
  // or simulate some jitter if we want it to work.
  // We'll throw to use Yahoo Finance fallback.
  throw new Error("Primary provider unavailable");
}

async function fetchFromYahooFallback(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=1d&interval=1d`;
  const response = await fetchWithTimeout(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
  });

  if (!response.ok) {
    throw new Error(`Yahoo API error: ${response.status}`);
  }

  const data = await response.json();
  const result = data.chart?.result?.[0];
  
  if (!result) {
    throw new Error('Invalid Yahoo response format');
  }

  const meta = result.meta;
  const price = meta.regularMarketPrice;
  const previousClose = meta.chartPreviousClose;
  const change = price - previousClose;
  const changePercent = (change / previousClose) * 100;

  return {
    symbol,
    price,
    change,
    changePercent,
    timestamp: Date.now()
  };
}

async function getQuote(symbol, retries = 2) {
  const cached = quoteCache.get(symbol);
  if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
    return cached;
  }

  let attempt = 0;
  let lastError;

  while (attempt <= retries) {
    try {
      let quote;
      try {
         quote = await fetchFromPrimary(symbol);
      } catch (err) {
         quote = await fetchFromYahooFallback(symbol);
      }
      
      quoteCache.set(symbol, quote);
      return quote;
    } catch (error) {
      lastError = error;
      attempt++;
      if (attempt <= retries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  console.error(`Failed to fetch quote for ${symbol}:`, lastError.message);

  const fallbackQuote = buildFallbackQuote(symbol, cached);
  quoteCache.set(symbol, fallbackQuote);
  return fallbackQuote;
}

export async function getQuotes(symbols) {
  const promises = symbols.map(symbol => getQuote(symbol));
  const results = await Promise.all(promises);
  return results.reduce((acc, quote) => {
    acc[quote.symbol] = quote;
    return acc;
  }, {});
}
