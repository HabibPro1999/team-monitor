import { useEffect, useRef, useState } from "react";
import type { MonitorEvent } from "../../../src/types/events";

export interface UseWebSocketResult {
  isConnected: boolean;
  events: MonitorEvent[];
  error: string | null;
  clearEvents: (sessionId?: string) => void;
}

export function useWebSocket(url: string): UseWebSocketResult {
  const [isConnected, setIsConnected] = useState(false);
  const [events, setEvents] = useState<MonitorEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number>(1000);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    function connect() {
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          setIsConnected(true);
          setError(null);
          reconnectTimeoutRef.current = 1000; // reset backoff
        };

        ws.onmessage = (event) => {
          try {
            const eventData = JSON.parse(event.data) as MonitorEvent;
            setEvents((prev) => [...prev, eventData]);
          } catch (err) {
            console.error("Failed to parse event:", err);
          }
        };

        ws.onerror = () => {
          setError("WebSocket error occurred");
        };

        ws.onclose = () => {
          setIsConnected(false);
          wsRef.current = null;

          // Exponential backoff: 1s → 2s → 4s → 8s → 16s → 30s (cap)
          const timeout = Math.min(reconnectTimeoutRef.current, 30000);
          reconnectTimeoutRef.current = timeout * 2;

          reconnectTimerRef.current = setTimeout(() => {
            connect();
          }, timeout);
        };
      } catch (err) {
        setError(`Failed to connect: ${err}`);
      }
    }

    connect();

    return () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [url]);

  function clearEvents(sessionId?: string) {
    if (sessionId) {
      setEvents((prev) => prev.filter((e) => e.sessionId !== sessionId));
    } else {
      setEvents([]);
    }
  }

  return { isConnected, events, error, clearEvents };
}
