interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function QuantityStepper({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  disabled = false,
  size = 'md',
}: QuantityStepperProps) {
  const handleDecrement = () => {
    if (!disabled && value > min) {
      onChange(Math.max(min, value - step));
    }
  };

  const handleIncrement = () => {
    if (!disabled && value < max) {
      onChange(Math.min(max, value + step));
    }
  };

  const sizes = {
    sm: {
      buttonSize: '24px',
      fontSize: '0.875rem',
      padding: '0.25rem',
    },
    md: {
      buttonSize: '28px',
      fontSize: '1rem',
      padding: '0.375rem',
    },
  };

  const s = sizes[size];

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.25rem',
      fontFamily: 'var(--font-body)',
    }}>
      <button
        onClick={handleDecrement}
        disabled={disabled || value <= min}
        style={{
          width: s.buttonSize,
          height: s.buttonSize,
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--color-soft-sage)',
          backgroundColor: disabled || value <= min ? '#F3F4F6' : 'white',
          color: disabled || value <= min ? 'var(--color-warm-grey)' : 'var(--color-deep-brown)',
          cursor: disabled || value <= min ? 'not-allowed' : 'pointer',
          fontSize: s.fontSize,
          fontWeight: 600,
        }}
      >
        −
      </button>
      <span style={{
        minWidth: '40px',
        textAlign: 'center',
        fontSize: s.fontSize,
        fontFamily: 'var(--font-body)',
        color: 'var(--color-dark-brown)',
      }}>
        {value}
      </span>
      <button
        onClick={handleIncrement}
        disabled={disabled || value >= max}
        style={{
          width: s.buttonSize,
          height: s.buttonSize,
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--color-soft-sage)',
          backgroundColor: disabled || value >= max ? '#F3F4F6' : 'white',
          color: disabled || value >= max ? 'var(--color-warm-grey)' : 'var(--color-deep-brown)',
          cursor: disabled || value >= max ? 'not-allowed' : 'pointer',
          fontSize: s.fontSize,
          fontWeight: 600,
        }}
      >
        +
      </button>
    </div>
  );
}