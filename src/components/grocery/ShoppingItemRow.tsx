import { useState } from 'react';

interface ShoppingItemRowProps {
  id: string;
  name: string;
  brand?: string | null;
  quantity?: string | null;
  unit?: string | null;
  checked: boolean;
  completed: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onQuantityChange?: (id: string, change: -1 | 1) => void;
  showQuantityControls?: boolean;
  status?: 'active' | 'in_cart' | 'fulfilled';
  product_id?: string | null;
  custom_name?: string | null;
  showPurchaseCheckbox?: boolean;
  onPurchaseToggle?: (id: string, checked: boolean) => void;
}

export function ShoppingItemRow({
  id,
  name,
  brand,
  quantity = '1',
  unit = 'piece',
  checked,
  completed,
  onToggle,
  onDelete,
  onQuantityChange,
  showQuantityControls = false,
  status = 'active',
  product_id,
  custom_name,
  showPurchaseCheckbox = false,
  onPurchaseToggle,
}: ShoppingItemRowProps) {
  const isFulfilled = status === 'fulfilled';
  const displayName = custom_name || name;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.75rem',
        borderRadius: 'var(--radius-md)',
        backgroundColor: isFulfilled ? 'var(--color-soft-sage)' : 'var(--color-warm-cream)',
        border: '1px solid var(--color-soft-sage)',
        opacity: isFulfilled ? 0.7 : 1,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
        {completed ? null : (
          <input
            type="checkbox"
            checked={checked || isFulfilled}
            onChange={() => onToggle(id)}
            disabled={isFulfilled}
            style={{
              width: '20px',
              height: '20px',
              accentColor: 'var(--color-deep-green)',
            }}
          />
        )}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>
            {displayName}
          </div>
          {brand && (
            <div style={{ fontSize: '0.75rem', color: 'var(--color-warm-grey)' }}>
              {brand}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {completed && (
          <input
            type="checkbox"
            checked
            readOnly
            aria-label={`Include ${displayName}`}
            style={{
              width: '20px',
              height: '20px',
              accentColor: 'var(--color-deep-green)',
            }}
          />
        )}
        {!completed && !showPurchaseCheckbox && (
          <button
            onClick={() => onToggle(id)}
            style={{
              padding: '0.25rem 0.5rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-muted-orange)',
              backgroundColor: 'white',
              color: 'var(--color-muted-orange)',
              fontFamily: 'var(--font-body)',
              fontSize: '0.75rem',
              cursor: 'pointer',
            }}
          >
            {checked ? '✓' : 'Mark as purchased'}
          </button>
        )}
        {showQuantityControls && !isFulfilled && onQuantityChange && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            fontFamily: 'var(--font-body)',
            fontSize: '0.875rem',
          }}>
            <button
              onClick={() => onQuantityChange(id, -1)}
              style={{
                width: '24px',
                height: '24px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-soft-sage)',
                backgroundColor: 'white',
                cursor: 'pointer',
              }}
            >
              −
            </button>
            <span>{quantity}</span>
            <button
              onClick={() => onQuantityChange(id, 1)}
              style={{
                width: '24px',
                height: '24px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-soft-sage)',
                backgroundColor: 'white',
                cursor: 'pointer',
              }}
            >
              +
            </button>
          </div>
        )}
        <button
          onClick={() => onDelete(id)}
          style={{
            padding: '0.25rem 0.5rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-muted-orange)',
            color: 'var(--color-muted-orange)',
            fontFamily: 'var(--font-body)',
            fontSize: '0.75rem',
            cursor: 'pointer',
          }}
        >
          Remove
        </button>
      </div>
    </div>
  );
}