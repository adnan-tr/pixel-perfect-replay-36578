import { useAuth } from '../contexts/AuthContext';
import { purchaseAPI, PurchaseResponse } from '../services/api';
import { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';

const STATUS_COLORS: Record<string, string> = {
  confirmed: 'var(--color-deep-green)',
  reversed: 'var(--color-muted-orange)',
};

export default function Purchases() {
  const { household } = useAuth();
  const [purchases, setPurchases] = useState<PurchaseResponse[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<PurchaseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [reversing, setReversing] = useState(false);

  const householdId = household.household?.id;

  useEffect(() => {
    if (!householdId) return;
    const fetchPurchases = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await purchaseAPI.list(householdId);
        setPurchases(data.data);
      } catch (e: any) {
        setError(e.message || 'Failed to load purchases');
      } finally {
        setLoading(false);
      }
    };
    fetchPurchases();
  }, [householdId]);

  const loadDetail = async (purchaseId: string) => {
    setDetailLoading(true);
    setSelectedId(purchaseId);
    setActionError(null);
    setActionSuccess(null);
    try {
      const data = await purchaseAPI.get(purchaseId);
      setSelected(data.data);
    } catch (e: any) {
      setActionError(e.message || 'Failed to load purchase');
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReverse = async () => {
    if (!selectedId) return;
    if (!window.confirm('Reverse this purchase? Inventory will be restored and the purchase marked reversed.')) return;
    setReversing(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await purchaseAPI.reverse(selectedId);
      const data = await purchaseAPI.list(householdId!);
      setPurchases(data.data);
      await loadDetail(selectedId);
      setActionSuccess('Purchase reversed. Inventory restored.');
    } catch (e: any) {
      setActionError(e.message || 'Failed to reverse purchase');
    } finally {
      setReversing(false);
    }
  };

  if (!householdId) {
    return (
      <main style={{ padding: '1rem', paddingTop: '60px' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-green)' }}>Purchases</h1>
        <div style={{
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'var(--color-soft-sage)',
          borderRadius: 'var(--radius-lg)',
          marginTop: '1rem',
        }}>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>
            Create a household first to view purchases.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: '1rem', paddingTop: '60px', maxWidth: '100%', overflowX: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-green)' }}>Purchases</h1>
        <Link to="/receipts" style={{ fontFamily: 'var(--font-body)', color: 'var(--color-deep-green)', fontSize: '0.875rem' }}>
          Receipts →
        </Link>
      </div>
      <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', marginBottom: '1rem' }}>
        Purchase history for your household.
      </p>

      {error && <p style={{ color: 'var(--color-muted-orange)', fontFamily: 'var(--font-body)', marginBottom: '1rem' }}>{error}</p>}
      {actionError && <p role="alert" style={{ color: 'var(--color-muted-orange)', fontFamily: 'var(--font-body)', marginBottom: '1rem' }}>{actionError}</p>}
      {actionSuccess && <p role="status" style={{ color: 'var(--color-deep-green)', fontFamily: 'var(--font-body)', marginBottom: '1rem' }}>{actionSuccess}</p>}

      {loading ? (
        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>Loading purchases...</p>
      ) : purchases.length === 0 ? (
        <div style={{
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'var(--color-soft-sage)',
          borderRadius: 'var(--radius-lg)',
        }}>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>No purchases yet</p>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', marginTop: '0.5rem' }}>
            Confirm a receipt to create your first purchase.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {purchases.map(p => {
              const total = p.lines.reduce((sum, l) => sum + parseFloat(l.total_price || '0'), 0);
              return (
                <button
                  key={p.id}
                  onClick={() => loadDetail(p.id)}
                  style={{
                    padding: '0.875rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${selectedId === p.id ? 'var(--color-deep-green)' : 'var(--color-soft-sage)'}`,
                    backgroundColor: selectedId === p.id ? 'var(--color-soft-sage)' : 'white',
                    textAlign: 'left',
                    fontFamily: 'var(--font-body)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ color: 'var(--color-dark-brown)', fontWeight: 600 }}>
                      {p.merchant_name}
                    </span>
                    <span style={{ color: STATUS_COLORS[p.status] || 'var(--color-warm-grey)', fontSize: '0.875rem' }}>
                      {p.status}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-warm-grey)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                    <span>{new Date(p.purchase_datetime).toLocaleDateString()} · {p.lines.length} item{p.lines.length === 1 ? '' : 's'}</span>
                    <span>{total.toFixed(2)} {p.currency}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {detailLoading && <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>Loading purchase...</p>}

          {selected && !detailLoading && (
            <div style={{
              padding: '1rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-soft-sage)',
              backgroundColor: 'white',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-dark-brown)', fontSize: '1.125rem', margin: 0 }}>
                  {selected.merchant_name}
                </h2>
                <span style={{ fontFamily: 'var(--font-body)', color: STATUS_COLORS[selected.status] || 'var(--color-warm-grey)', fontSize: '0.875rem' }}>
                  {selected.status}
                </span>
              </div>
              <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                {new Date(selected.purchase_datetime).toLocaleString()} · {selected.currency}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                {selected.lines.map(line => (
                  <div
                    key={line.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '0.625rem 0.75rem',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--color-warm-cream)',
                      border: '1px solid var(--color-soft-sage)',
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.9375rem',
                    }}
                  >
                    <span style={{ color: 'var(--color-dark-brown)' }}>
                      {line.product_name || line.product_id}
                    </span>
                    <span style={{ color: 'var(--color-warm-grey)' }}>
                      {line.quantity} {line.unit} × {line.unit_price} = {line.total_price}
                    </span>
                  </div>
                ))}
              </div>

              {selected.status === 'confirmed' && (
                <button
                  onClick={handleReverse}
                  disabled={reversing}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-muted-orange)',
                    color: 'var(--color-muted-orange)',
                    backgroundColor: 'white',
                    fontFamily: 'var(--font-body)',
                    fontWeight: 600,
                    cursor: reversing ? 'not-allowed' : 'pointer',
                    opacity: reversing ? 0.6 : 1,
                  }}
                >
                  {reversing ? 'Reversing...' : 'Reverse purchase'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}