import { useOnlineStatus } from '../../pwa/useOnlineStatus';

export function OfflineBanner() {
  const online = useOnlineStatus();

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1100,
        padding: '0.5rem 1rem',
        backgroundColor: 'var(--color-muted-orange)',
        color: 'white',
        fontFamily: 'var(--font-body)',
        fontSize: '0.875rem',
        textAlign: 'center',
      }}
    >
      You&apos;re offline. Showing last synced data where available. Changes cannot be saved until you reconnect.
    </div>
  );
}