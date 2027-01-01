interface StatusBadgeProps {
  status: 'well_stocked' | 'low_stock' | 'near_expiry' | 'completed' | 'pending';
  label?: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, label, size = 'md' }: StatusBadgeProps) {
  const statusConfig = {
    well_stocked: {
      bg: '#22C55E',
      text: 'white',
      icon: '✓',
      defaultLabel: 'Well Stocked',
    },
    low_stock: {
      bg: '#F59E0B',
      text: 'white',
      icon: '⚠',
      defaultLabel: 'Running Low',
    },
    near_expiry: {
      bg: '#EF4444',
      text: 'white',
      icon: '⏰',
      defaultLabel: 'Near Expiry',
    },
    completed: {
      bg: '#10B981',
      text: 'white',
      icon: '✓',
      defaultLabel: 'Completed',
    },
    pending: {
      bg: '#6B7280',
      text: 'white',
      icon: '⋯',
      defaultLabel: 'Pending',
    },
  };

  const config = statusConfig[status];
  const displayLabel = label || config.defaultLabel;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'sm' ? '0.25rem' : '0.5rem',
        padding: size === 'sm' ? '0.25rem 0.5rem' : '0.5rem 0.75rem',
        borderRadius: 'var(--radius-full)',
        backgroundColor: config.bg,
        color: config.text,
        fontFamily: 'var(--font-body)',
        fontSize: size === 'sm' ? '0.75rem' : '0.875rem',
        fontWeight: 500,
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <span>{config.icon}</span>
        {config.icon === '⚠' && '!' /* Add emphasis for warning */}
      </span>
      {displayLabel}
    </span>
  );
}