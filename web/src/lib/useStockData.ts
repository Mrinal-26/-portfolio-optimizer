import { useEffect, useRef, useState } from 'react';

export interface LiveQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  timestamp: number;
  simulated?: boolean;
}

export type ConnectionState = 'Connecting' | 'Live' | 'Polling' | 'Offline';

export function useStockData(enabled = true) {
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const [connectionState, setConnectionState] = useState<ConnectionState>('Connecting');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const pollIntervalRef = useRef<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const connectionStateRef = useRef<ConnectionState>('Connecting');

  useEffect(() => {
    if (!enabled) return;

    let active = true;

    const stopPolling = () => {
      if (pollIntervalRef.current !== null) {
        window.clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };

    const closeStream = () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };

    const setState = (next: ConnectionState) => {
      connectionStateRef.current = next;
      setConnectionState(next);
    };

    const startPolling = async () => {
      if (!active) return;

      stopPolling();
      setState('Polling');

      const fetchQuotes = async () => {
        try {
          const res = await fetch('/api/stocks', { cache: 'no-store' });
          if (!res.ok) throw new Error(`Polling fetch failed (${res.status})`);

          const data = await res.json();
          if (!active) return;

          if (data.quotes) {
            setQuotes(data.quotes);
            setLastUpdated(new Date());
          }
          setState('Polling');
        } catch {
          if (active) setState('Offline');
        }
      };

      await fetchQuotes();
      if (active) {
        pollIntervalRef.current = window.setInterval(() => {
          void fetchQuotes();
        }, 5000);
      }
    };

    const startSSE = () => {
      if (!active) return;

      stopPolling();
      closeStream();
      setState('Connecting');

      const es = new EventSource('/api/stocks/stream');
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(event.data);
          if (data.quotes) {
            setQuotes(data.quotes);
            setLastUpdated(new Date());
            setState('Live');
            return;
          }
          if (data.error) {
            closeStream();
            void startPolling();
          }
        } catch {
          // Ignore malformed frame and keep stream open
        }
      };

      es.onerror = () => {
        closeStream();
        if (active) void startPolling();
      };
    };

    startSSE();

    const reconnectTimer = window.setInterval(() => {
      if (!active) return;
      if (connectionStateRef.current === 'Polling' || connectionStateRef.current === 'Offline') {
        startSSE();
      }
    }, 15000);

    return () => {
      active = false;
      closeStream();
      stopPolling();
      window.clearInterval(reconnectTimer);
    };
  }, [enabled]);

  return { quotes, connectionState, lastUpdated };
}
