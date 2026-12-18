import { useMemo } from 'react';
import type { ConnectionState, LiveQuote } from '../lib/useStockData';

const TICKER_SYMBOLS = [
  'AAPL', 'NVDA', 'JPM', 'BAC', 'JNJ', 'PFE', 'XOM', 'CVX',
  'MSFT', 'AMZN', 'GOOGL', 'TSLA', 'V', 'UNH',
] as const;

const COMPANY_NAMES: Record<string, string> = {
  AAPL: 'Apple Inc.',
  NVDA: 'NVIDIA Corp.',
  JPM: 'JPMorgan Chase',
  BAC: 'Bank of America',
  JNJ: 'Johnson & Johnson',
  PFE: 'Pfizer Inc.',
  XOM: 'Exxon Mobil',
  CVX: 'Chevron Corp.',
  MSFT: 'Microsoft Corp.',
  AMZN: 'Amazon.com Inc.',
  GOOGL: 'Alphabet Inc.',
  TSLA: 'Tesla Inc.',
  V: 'Visa Inc.',
  UNH: 'UnitedHealth Group',
};

interface StockTickerProps {
  quotes: Record<string, LiveQuote>;
  connectionState: ConnectionState;
  lastUpdated: Date | null;
}

export function StockTicker({ quotes = {}, connectionState, lastUpdated }: StockTickerProps) {
  const items = useMemo(() => {
    return TICKER_SYMBOLS.map(sym => {
      const q = quotes[sym];
      if (!q) return null;
      const isUp = q.changePercent >= 0;
      const sign = q.change >= 0 ? '+' : '-';
      return {
        sym,
        name: COMPANY_NAMES[sym] || sym,
        price: q.price.toFixed(2),
        pct: Math.abs(q.changePercent).toFixed(2),
        delta: `${sign}$${Math.abs(q.change).toFixed(2)}`,
        isUp,
        simulated: Boolean(q.simulated),
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [quotes]);

  const anySimulated = items.length > 0 && items.every(i => i.simulated);
  const statusKind =
    connectionState === 'Offline'
      ? 'offline'
      : connectionState === 'Connecting' && items.length === 0
        ? 'connecting'
        : anySimulated
          ? 'simulated'
          : 'live';

  const statusLabel =
    statusKind === 'live'
      ? 'LIVE'
      : statusKind === 'simulated'
        ? 'SIM'
        : statusKind === 'connecting'
          ? 'SYNC'
          : 'OFFLINE';

  const statusTitle = [
    statusKind === 'live'
      ? 'Live Yahoo Finance quotes'
      : statusKind === 'simulated'
        ? 'Simulated fallback quotes (live feed unreachable)'
        : statusKind === 'connecting'
          ? 'Connecting to stock stream'
          : 'Stock feed offline',
    lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : null,
    'Hover ticker to pause',
  ]
    .filter(Boolean)
    .join(' · ');

  const renderGroup = (prefix: string, ariaHidden?: boolean) => (
    <div className="ticker-group" aria-hidden={ariaHidden}>
      {items.map(item => (
        <span
          key={`${prefix}-${item.sym}`}
          className="ticker-item"
          title={`${item.name} (${item.sym}): $${item.price} (${item.delta})`}
        >
          <span className="ticker-sym">{item.sym}</span>
          <span className="ticker-price">${item.price}</span>
          <span className={`ticker-chg ${item.isUp ? 'up' : 'down'}`}>
            {item.isUp ? '▲' : '▼'} {item.pct}%
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      className="ticker-bar"
      role="region"
      aria-label="Live stock ticker (hover to pause)"
      title={statusTitle}
    >
      <div className={`ticker-status is-${statusKind}`}>
        <span className="ticker-dot" aria-hidden="true" />
        <span>{statusLabel}</span>
      </div>

      <div className="ticker-viewport">
        {items.length > 0 ? (
          <div className="ticker-track">
            {renderGroup('a')}
            {renderGroup('b', true)}
          </div>
        ) : (
          <div className="ticker-empty">
            {connectionState === 'Offline'
              ? 'Market feed offline — retrying connection…'
              : 'Loading live stock quotes…'}
          </div>
        )}
      </div>

      <div className="ticker-pause-badge" aria-hidden="true">
        <span className="material-symbols-outlined" style={{ fontSize: 13 }}>pause</span>
        <span>PAUSED</span>
      </div>
    </div>
  );
}
