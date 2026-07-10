import { useEffect, useState, useRef } from 'react';

export interface LiveQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  timestamp: number;
}

export type ConnectionState = 'Connecting' | 'Live' | 'Polling' | 'Offline';

export function useStockData() {
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const [connectionState, setConnectionState] = useState<ConnectionState>('Connecting');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const pollIntervalRef = useRef<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const connectionStateRef = useRef<ConnectionState>('Connecting');

  useEffect(() => {
    let active = true;

    const stopPolling = () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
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
        } catch (err) {
          console.error('Polling error:', err);
          if (active) setState('Offline');
        }
      };

      await fetchQuotes();
      pollIntervalRef.current = window.setInterval(fetchQuotes, 5000);
    };

    const startSSE = () => {
      if (!active) return;

      stopPolling();
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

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
            console.error('SSE data error:', data.error);
            void startPolling();
          }
        } catch (err) {
          console.error('Error parsing SSE data:', err);
        }
      };

      es.onerror = (err) => {
        console.error('SSE connection error:', err);
        es.close();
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
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      stopPolling();
      window.clearInterval(reconnectTimer);
    };
  }, []);

  return { quotes, connectionState, lastUpdated };
}
