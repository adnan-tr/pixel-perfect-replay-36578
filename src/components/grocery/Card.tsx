export interface CardProps {
  variant?: 'default' | 'interactive' | 'header';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  border?: boolean;
  shadow?: 'none' | 'sm' | 'md';
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

export function Card({
  variant = 'default',
  padding = 'md',
  border = true,
  shadow = 'sm',
  onClick,
  children,
  className = '',
  style,
  header,
  footer,
}: CardProps) {
  const paddingValues = {
    none: '0',
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
  };

  const shadowValues = {
    none: 'none',
    sm: '0 2px 8px rgba(0, 0, 0, 0.08)',
    md: '0 4px 16px rgba(0, 0, 0, 0.10)',
  };

  const baseStyles = {
    backgroundColor: 'white',
    borderRadius: 'var(--radius-lg)',
    padding: paddingValues[padding],
    boxShadow: shadowValues[shadow],
    border: border ? '1px solid var(--color-soft-sage)' : 'none',
    overflow: 'hidden',
  };

  return (
    <div
      onClick={onClick}
      className={className}
      style={{
        ...baseStyles,
        ...(style || {}),
        ...(onClick && { cursor: 'pointer', transition: 'transform 0.15s ease, box-shadow 0.15s ease' }),
      }}
    >
      {header && (
        <div style={{ borderBottom: border ? '1px solid var(--color-soft-sage)' : 'none', marginBottom: padding === 'none' ? '0' : paddingValues[padding] }}>
          {header}
        </div>
      )}
      <div>{children}</div>
      {footer && (
        <div style={{ borderTop: border ? '1px solid var(--color-soft-sage)' : 'none', marginTop: padding === 'none' ? '0' : paddingValues[padding] }}>
          {footer}
        </div>
      )}
    </div>
  );
}