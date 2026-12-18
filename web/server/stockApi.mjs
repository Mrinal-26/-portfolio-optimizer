const CACHE_TTL_MS = 8 * 1000;

export const DEFAULT_SYMBOLS = [
  'AAPL', 'NVDA', 'JPM', 'BAC', 'JNJ', 'PFE', 'XOM', 'CVX',
  'MSFT', 'AMZN', 'GOOGL', 'TSLA', 'V', 'UNH',
];

const quoteCache = new Map();

const FALLBACK_QUOTES = {
  AAPL:  { price: 228.42, volatility: 0.65 },
  NVDA:  { price: 142.18, volatility: 1.75 },
  JPM:   { price: 220.39, volatility: 0.52 },
  BAC:   { price: 43.34,  volatility: 0.34 },
  JNJ:   { price: 157.18, volatility: 0.31 },
  PFE:   { price: 28.43,  volatility: 0.28 },
  XOM:   { price: 120.67, volatility: 0.46 },
  CVX:   { price: 162.14, volatility: 0.44 },
  MSFT:  { price: 425.60, volatility: 0.95 },
  AMZN:  { price: 186.45, volatility: 0.85 },
  GOOGL: { price: 174.12, volatility: 0.72 },
  TSLA:  { price: 248.90, volatility: 2.15 },
  V:     { price: 289.30, volatility: 0.55 },
  UNH:   { price: 542.10, volatility: 1.10 },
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
  const change = roundToCents(nextPrice - profile.price);
  const changePercent = profile.price > 0 ? roundToCents((change / profile.price) * 100) : 0;

  return {
    symbol,
    price: nextPrice,
    change,
    changePercent,
    timestamp: now,
    simulated: true,
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 3500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function fetchFromYahoo(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;
  const response = await fetchWithTimeout(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });

  if (!response.ok) {
    throw new Error(`Yahoo API error: ${response.status}`);
  }

  const data = await response.json();
  const result = data?.chart?.result?.[0];
  const meta = result?.meta;
  const price = Number(meta?.regularMarketPrice);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('Invalid Yahoo response format');
  }

  const previousClose = Number(meta?.chartPreviousClose ?? meta?.previousClose ?? price);
  const hasPrev = Number.isFinite(previousClose) && previousClose > 0;
  const change = hasPrev ? roundToCents(price - previousClose) : 0;
  const changePercent = hasPrev ? roundToCents((change / previousClose) * 100) : 0;

  return {
    symbol,
    price: roundToCents(price),
    change,
    changePercent,
    timestamp: Date.now(),
    simulated: false,
  };
}

async function getQuote(symbol, retries = 1) {
  const cached = quoteCache.get(symbol);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached;
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const quote = await fetchFromYahoo(symbol);
      quoteCache.set(symbol, quote);
      return quote;
    } catch {
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 300 * (attempt + 1)));
      }
    }
  }

  const fallbackQuote = buildFallbackQuote(symbol, cached);
  quoteCache.set(symbol, fallbackQuote);
  return fallbackQuote;
}

export async function getQuotes(symbols = DEFAULT_SYMBOLS) {
  const results = await Promise.all(symbols.map(symbol => getQuote(symbol)));
  return results.reduce((acc, quote) => {
    acc[quote.symbol] = quote;
    return acc;
  }, {});
}
