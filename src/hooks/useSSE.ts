import { useEffect, useRef, useCallback, useState } from 'react';
import { API_BASE, SSEEvent } from '../services/api';

interface UseSSEReturn {
  isConnected: boolean;
  lastEvent: SSEEvent | null;
  error: Error | null;
  connect: () => void;
  disconnect: () => void;
}

export function useSSE(householdId: string | null, onEvent?: (event: SSEEvent) => void): UseSSEReturn {
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<SSEEvent | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const maxReconnectAttempts = 10;
  const baseReconnectDelay = 1000;

  const connect = useCallback(() => {
    if (!householdId) return;
    if (eventSourceRef.current) return;

    const url = `${API_BASE}/households/${householdId}/events`;

    try {
      const eventSource = new EventSource(url, { withCredentials: true });
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        setIsConnected(true);
        setError(null);
        reconnectAttemptsRef.current = 0;
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = {
            event: event.type || 'message',
            data,
          };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse SSE message:', event.data);
        }
      };

      eventSource.addEventListener('connection', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'connection', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse connection event:', event.data);
        }
      });

      eventSource.addEventListener('heartbeat', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'heartbeat', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse heartbeat event:', event.data);
        }
      });

      eventSource.addEventListener('notification.created', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'notification.created', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse notification event:', event.data);
        }
      });

      eventSource.addEventListener('product.expiring', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'product.expiring', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse product.expiring event:', event.data);
        }
      });

      eventSource.addEventListener('product.low_stock', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'product.low_stock', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse product.low_stock event:', event.data);
        }
      });

      eventSource.addEventListener('pantry.updated', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'pantry.updated', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse pantry event:', event.data);
        }
      });

      eventSource.addEventListener('shopping_list.updated', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'shopping_list.updated', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse shopping list event:', event.data);
        }
      });

      eventSource.addEventListener('shopping_list.created', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'shopping_list.created', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse shopping list created event:', event.data);
        }
      });

      eventSource.addEventListener('shopping_list.deleted', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'shopping_list.deleted', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse shopping list deleted event:', event.data);
        }
      });

      eventSource.addEventListener('purchase.confirmed', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'purchase.confirmed', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse purchase confirmed event:', event.data);
        }
      });

      eventSource.addEventListener('purchase.reversed', (event) => {
        try {
          const data = JSON.parse(event.data);
          const sseEvent: SSEEvent = { event: 'purchase.reversed', data };
          setLastEvent(sseEvent);
          onEvent?.(sseEvent);
        } catch {
          console.warn('Failed to parse purchase reversed event:', event.data);
        }
      });

      eventSource.onerror = (err) => {
        console.error('SSE error:', err);
        setIsConnected(false);
        setError(new Error('SSE connection error'));
        eventSource.close();
        eventSourceRef.current = null;

        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          const delay = baseReconnectDelay * Math.pow(2, reconnectAttemptsRef.current);
          reconnectTimeoutRef.current = window.setTimeout(() => {
            reconnectAttemptsRef.current += 1;
            connect();
          }, delay);
        } else {
          setError(new Error('Max reconnection attempts reached'));
        }
      };
    } catch {
      setError(new Error('Failed to create SSE connection'));
    }
  }, [householdId, onEvent]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsConnected(false);
    reconnectAttemptsRef.current = 0;
  }, []);

  useEffect(() => {
    if (householdId) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [householdId, connect, disconnect]);

  return { isConnected, lastEvent, error, connect, disconnect };
}
