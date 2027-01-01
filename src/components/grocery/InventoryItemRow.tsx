interface InventoryItemRowProps {
  id: string;
  name: string;
  brand?: string | null;
  quantity?: string | null;
  unit?: string | null;
  quantityDisplay?: string;
  status?: 'well_stocked' | 'low_stock' | 'near_expiry' | 'empty';
  onEdit?: (item: any) => void;
  showEditButton?: boolean;
  expiryDate?: string | null;
  lowStockThreshold?: string | null;
  lastVerifiedAt?: string | null;
  isLowStock?: boolean;
  productTrackingMode?: string;
  level?: string | null;
  isPresent?: boolean | null;
}

export function InventoryItemRow({
  id,
  name,
  brand,
  quantity,
  unit,
  quantityDisplay,
  status = 'well_stocked',
  onEdit,
  showEditButton = false,
  expiryDate,
  lowStockThreshold,
  lastVerifiedAt,
  isLowStock = false,
  productTrackingMode,
  level,
  isPresent,
}: InventoryItemRowProps) {
  const getStatusColor = () => {
    if (isLowStock) return '#E67E22';
    if (status === 'near_expiry') return '#EF4444';
    if (status === 'empty') return '#E67E22';
    return '#1E4D34';
  };

  const getStatusText = () => {
    if (isLowStock) return 'Low Stock';
    if (status === 'near_expiry') return 'Near Expiry';
    if (status === 'empty') return 'Empty';
    return quantityDisplay || 'In Stock';
  };

  const isNearExpiry = expiryDate && new Date(expiryDate) < new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        borderRadius: 'var(--radius-lg)',
        backgroundColor: 'white',
        border: '1px solid var(--color-soft-sage)',
      }}
    >
      <div style={{ flex: 1 }}>
        <h3 style={{
          fontFamily: 'var(--font-heading)',
          color: 'var(--color-deep-brown)',
          margin: '0 0 0.25rem 0',
          fontSize: '1rem',
        }}>
          {name}
          {brand && (
            <span style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', fontSize: '0.875rem' }}>
              {' - ' + brand}
            </span>
          )}
        </h3>
        <p style={{
          fontFamily: 'var(--font-body)',
          color: getStatusColor(),
          margin: 0,
          fontSize: '0.875rem',
        }}>
          {getStatusText()}
          {isNearExpiry && (
            <span style={{ color: '#E74C3C', marginLeft: '0.5rem' }}>⚠ Near expiry</span>
          )}
        </p>
      </div>
      {showEditButton && onEdit && (
        <button
          onClick={() => onEdit({ 
            id, 
            product_name: name, 
            product_brand: brand, 
            product_base_unit: unit, 
            is_low_stock: isLowStock, 
            nearest_expiry_date: expiryDate, 
            product_tracking_mode: productTrackingMode, 
            level, 
            is_present: isPresent,
            low_stock_threshold: lowStockThreshold,
            last_verified_at: lastVerifiedAt,
          })}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-deep-green)',
            backgroundColor: 'white',
            fontFamily: 'var(--font-body)',
            fontSize: '0.875rem',
          }}
        >
          Edit
        </button>
      )}
    </div>
  );
}