import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSSE } from '../hooks/useSSE';
import { apiFetch, HouseholdNotification } from '../services/api';

interface NotificationContextValue {
  notifications: HouseholdNotification[];
  unreadCount: number;
  isSSEConnected: boolean;
  lastEvent: { event: string; data: unknown } | null;
  error: Error | null;
  loadNotifications: (householdId: string) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  clearNotification: (notificationId: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  reset: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const useNotificationContext = (): NotificationContextValue => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotificationContext must be used within NotificationProvider');
  return ctx;
};

export const NotificationProvider = ({ householdId, children }: { householdId: string | null; children: ReactNode }) => {
  const [notifications, setNotifications] = useState<HouseholdNotification[]>([]);

  const { isConnected, lastEvent, error } = useSSE(householdId);
  const [sseError, setSSEError] = useState<Error | null>(null);

  useEffect(() => {
    if (lastEvent) {
      if (lastEvent.event === 'notification.created') {
        const newNotif = lastEvent.data as unknown as HouseholdNotification;
        setNotifications(prev => [newNotif, ...prev]);
      }
    }
  }, [lastEvent]);

  useEffect(() => {
    setSSEError(error);
  }, [error]);

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const loadNotifications = async (householdId: string) => {
    try {
      const result = await apiFetch<{ data: HouseholdNotification[] }>(`/households/${householdId}/notifications`);
      setNotifications(result.data || []);
    } catch (e) {
      console.error('Failed to load notifications:', e);
    }
  };

  const markAsRead = async (notificationId: string) => {
    if (!householdId) return;
    try {
      await apiFetch<{ data: { id: string; read_at: string | null } }>(`/households/${householdId}/notifications/${notificationId}/read`, {
        method: 'POST',
      });
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read_at: new Date().toISOString() } : n)
      );
    } catch (e) {
      console.error('Failed to mark as read:', e);
    }
  };

  const clearNotification = async (notificationId: string) => {
    if (!householdId) return;
    try {
      await apiFetch<{ data: { id: string; deleted?: boolean } }>(`/households/${householdId}/notifications/${notificationId}/read`, {
        method: 'POST',
      });
      setNotifications(prev => prev.filter((n) => n.id !== notificationId));
    } catch (e) {
      console.error('Failed to clear notification:', e);
    }
  };

  const refreshNotifications = async () => {
    await loadNotifications(householdId || '');
  };

  const reset = () => {
    setNotifications([]);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isSSEConnected: isConnected,
        lastEvent: lastEvent ? { event: lastEvent.event, data: lastEvent.data } : null,
        error: sseError,
        loadNotifications,
        markAsRead,
        clearNotification,
        refreshNotifications,
        reset,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const ctx = useNotificationContext();
  return ctx;
};