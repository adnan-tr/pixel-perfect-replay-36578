interface SuggestionCardProps {
  title: string;
  description?: string;
  imageUrl?: string;
  actionLabel?: string;
  onAction?: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function SuggestionCard({
  title,
  description,
  imageUrl,
  actionLabel = 'View',
  onAction,
  disabled = false,
  loading = false,
}: SuggestionCardProps) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      padding: '1rem',
      borderRadius: 'var(--radius-lg)',
      backgroundColor: 'var(--color-soft-sage)',
      border: '1px solid var(--color-soft-sage)',
    }}>
      {imageUrl && (
        <img
          src={imageUrl}
          alt={title}
          style={{
            width: '100%',
            height: '120px',
            objectFit: 'cover',
            borderRadius: 'var(--radius-md)',
          }}
        />
      )}
      <div style={{ flex: 1 }}>
        <h3 style={{
          fontFamily: 'var(--font-heading)',
          color: 'var(--color-deep-brown)',
          margin: '0 0 0.5rem 0',
          fontSize: '1.125rem',
        }}>
          {title}
        </h3>
        {description && (
          <p style={{
            fontFamily: 'var(--font-body)',
            color: 'var(--color-warm-grey)',
            margin: '0 0 1rem 0',
            fontSize: '0.875rem',
          }}>
            {description}
          </p>
        )}
      </div>
      {onAction && (
        <button
          onClick={onAction}
          disabled={disabled || loading}
          style={{
            width: '100%',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: disabled || loading ? '#E6EBD7' : 'var(--color-deep-green)',
            color: 'white',
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            fontSize: '1rem',
            cursor: disabled || loading ? 'not-allowed' : 'pointer',
            opacity: disabled || loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Loading...' : actionLabel}
        </button>
      )}
    </div>
  );
}