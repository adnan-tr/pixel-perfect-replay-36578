import { useAuth } from '../contexts/AuthContext';
import {
  receiptAPI,
  receiptFileAPI,
  productAPI,
  ReceiptResponse,
  HouseholdProduct,
} from '../services/api';
import { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const STATUS_COLORS: Record<string, string> = {
  uploaded: 'var(--color-warm-grey)',
  processing: 'var(--color-muted-orange)',
  completed: 'var(--color-deep-green)',
  confirmed: 'var(--color-deep-green)',
};

export default function Receipts() {
  const { household } = useAuth();
  const [receipts, setReceipts] = useState<ReceiptResponse[]>([]);
  const [products, setProducts] = useState<HouseholdProduct[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ReceiptResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newNotes, setNewNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Manual line entry form
  const [lineProductId, setLineProductId] = useState('');
  const [lineQuantity, setLineQuantity] = useState('1');
  const [lineUnitPrice, setLineUnitPrice] = useState('');
  const [addingLine, setAddingLine] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const householdId = household.household?.id;

  useEffect(() => {
    if (!householdId) return;
    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const [receiptsData, productsData] = await Promise.all([
          receiptAPI.list(householdId),
          productAPI.list(householdId),
        ]);
        setReceipts(receiptsData.data);
        setProducts(productsData.data);
      } catch (e: any) {
        setError(e.message || 'Failed to load receipts');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [householdId]);

  const loadDetail = async (receiptId: string) => {
    if (!householdId) return;
    setSelectedId(receiptId);
    setDetailLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const data = await receiptAPI.get(householdId, receiptId);
      setSelected(data.data);
    } catch (e: any) {
      setActionError(e.message || 'Failed to load receipt');
      setSelected(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshReceipts = async () => {
    if (!householdId) return;
    try {
      const data = await receiptAPI.list(householdId);
      setReceipts(data.data);
    } catch (e) {
      console.error('Failed to refresh receipts:', e);
    }
  };

  const handleCreate = async () => {
    if (!householdId || !newNotes.trim()) return;
    setCreating(true);
    setActionError(null);
    try {
      const data = await receiptAPI.create(householdId, newNotes.trim());
      setNewNotes('');
      await refreshReceipts();
      await loadDetail(data.data.receipt_id);
    } catch (e: any) {
      setActionError(e.message || 'Failed to create receipt');
    } finally {
      setCreating(false);
    }
  };

  const handleUpload = async (file: File) => {
    if (!householdId || !selectedId) return;
    setUploading(true);
    setActionError(null);
    try {
      await receiptFileAPI.upload(householdId, selectedId, file);
      await loadDetail(selectedId);
      await refreshReceipts();
      setActionSuccess('File uploaded. Receipt is processing.');
    } catch (e: any) {
      setActionError(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAddLine = async () => {
    if (!householdId || !selectedId || !lineProductId) return;
    setAddingLine(true);
    setActionError(null);
    try {
      await receiptAPI.addLine(householdId, selectedId, {
        product_id: lineProductId,
        quantity: lineQuantity || '1',
        ...(lineUnitPrice ? { unit_price: lineUnitPrice } : {}),
      });
      setLineProductId('');
      setLineQuantity('1');
      setLineUnitPrice('');
      await loadDetail(selectedId);
      await refreshReceipts();
      setActionSuccess('Line added.');
    } catch (e: any) {
      setActionError(e.message || 'Failed to add line');
    } finally {
      setAddingLine(false);
    }
  };

  const handleCorrectLine = async (lineId: string, currentQty: string) => {
    if (!householdId || !selectedId) return;
    const nextQty = window.prompt('Corrected quantity:', currentQty);
    if (nextQty === null || nextQty.trim() === '') return;
    const line = selected?.lines?.find(l => l.id === lineId);
    if (!line) return;
    setActionError(null);
    try {
      await receiptAPI.correctLine(householdId, selectedId, lineId, {
        product_id: line.product_id,
        quantity: nextQty.trim(),
        unit: line.unit,
        corrected: true,
      });
      await loadDetail(selectedId);
      setActionSuccess('Line corrected.');
    } catch (e: any) {
      setActionError(e.message || 'Failed to correct line');
    }
  };

  const handleDownload = async () => {
    if (!householdId || !selected?.file_path) return;
    setDownloading(true);
    setActionError(null);
    try {
      const blob = await receiptFileAPI.download(householdId, selected.id, selected.file_path);
      downloadBlob(blob, selected.file_path);
      setActionSuccess('Receipt file downloaded.');
    } catch (e: any) {
      setActionError(e.message || 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirm = async () => {
    if (!householdId || !selectedId || confirming) return;
    setConfirming(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const data = await receiptAPI.confirm(householdId, selectedId);
      await loadDetail(selectedId);
      await refreshReceipts();
      setActionSuccess(`Receipt confirmed. Purchase ${data.data.purchase_id} created and inventory updated.`);
    } catch (e: any) {
      setActionError(e.message || 'Failed to confirm receipt');
    } finally {
      setConfirming(false);
    }
  };

  if (!householdId) {
    return (
      <main style={{ padding: '1rem', paddingTop: '60px' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-green)' }}>Receipts</h1>
        <div style={{
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'var(--color-soft-sage)',
          borderRadius: 'var(--radius-lg)',
          marginTop: '1rem',
        }}>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>
            Create a household first to manage receipts.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: '1rem', paddingTop: '60px', maxWidth: '100%', overflowX: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.5rem' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-green)' }}>Receipts</h1>
        <Link to="/purchases" style={{ fontFamily: 'var(--font-body)', color: 'var(--color-deep-green)', fontSize: '0.875rem' }}>
          View purchases →
        </Link>
      </div>
      <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', marginBottom: '1rem' }}>
        Upload receipts, enter items manually, then confirm to create a purchase.
      </p>

      {error && <p style={{ color: 'var(--color-muted-orange)', fontFamily: 'var(--font-body)', marginBottom: '1rem' }}>{error}</p>}
      {actionError && <p role="alert" style={{ color: 'var(--color-muted-orange)', fontFamily: 'var(--font-body)', marginBottom: '1rem' }}>{actionError}</p>}
      {actionSuccess && <p role="status" style={{ color: 'var(--color-deep-green)', fontFamily: 'var(--font-body)', marginBottom: '1rem' }}>{actionSuccess}</p>}

      <div style={{
        padding: '1rem',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-soft-sage)',
        backgroundColor: 'white',
        marginBottom: '1rem',
      }}>
        <label style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-dark-brown)', display: 'block', marginBottom: '0.5rem' }}>
          New receipt
        </label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder="Notes (e.g. Weekly shop at Market St)"
            value={newNotes}
            onChange={e => setNewNotes(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            style={{
              flex: 1,
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-soft-sage)',
              fontFamily: 'var(--font-body)',
              fontSize: '1rem',
            }}
          />
          <button
            onClick={handleCreate}
            disabled={creating || !newNotes.trim()}
            style={{
              padding: '0.75rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-deep-green)',
              color: 'white',
              fontFamily: 'var(--font-body)',
              fontWeight: 600,
              cursor: creating || !newNotes.trim() ? 'not-allowed' : 'pointer',
              opacity: creating || !newNotes.trim() ? 0.6 : 1,
            }}
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>Loading receipts...</p>
      ) : receipts.length === 0 ? (
        <div style={{
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'var(--color-soft-sage)',
          borderRadius: 'var(--radius-lg)',
        }}>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>No receipts yet</p>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', marginTop: '0.5rem' }}>
            Create a receipt above to start scanning or entering items.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {receipts.map(r => (
              <button
                key={r.id}
                onClick={() => loadDetail(r.id)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${selectedId === r.id ? 'var(--color-deep-green)' : 'var(--color-soft-sage)'}`,
                  backgroundColor: selectedId === r.id ? 'var(--color-soft-sage)' : 'white',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.875rem',
                }}
              >
                {r.notes || 'Receipt'} ·{' '}
                <span style={{ color: STATUS_COLORS[r.status] || 'var(--color-warm-grey)' }}>{r.status}</span>
              </button>
            ))}
          </div>

          {detailLoading && <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>Loading receipt...</p>}

          {selected && !detailLoading && (
            <div style={{
              padding: '1rem',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-soft-sage)',
              backgroundColor: 'white',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-dark-brown)', fontSize: '1.125rem', margin: 0 }}>
                  {selected.notes || 'Receipt'}
                </h2>
                <span style={{ fontFamily: 'var(--font-body)', color: STATUS_COLORS[selected.status] || 'var(--color-warm-grey)', fontSize: '0.875rem' }}>
                  {selected.status}
                </span>
              </div>

              {selected.purchase_id && (
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                  Linked purchase:{' '}
                  <Link to="/purchases" style={{ color: 'var(--color-deep-green)' }}>{selected.purchase_id}</Link>
                </p>
              )}

              {selected.status !== 'confirmed' && (
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-dark-brown)', display: 'block', marginBottom: '0.5rem' }}>
                    Upload receipt image (JPG, PNG, or PDF, max 10MB)
                  </label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    disabled={uploading}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleUpload(file);
                      e.target.value = '';
                    }}
                    style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem' }}
                  />
                  {uploading && <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Uploading...</p>}
                </div>
              )}

              {selected.file_path && (
                <div style={{ marginBottom: '1rem' }}>
                  <button
                    onClick={handleDownload}
                    disabled={downloading}
                    style={{
                      padding: '0.625rem 1.25rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--color-deep-green)',
                      color: 'var(--color-deep-green)',
                      backgroundColor: 'white',
                      fontFamily: 'var(--font-body)',
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      cursor: downloading ? 'not-allowed' : 'pointer',
                      opacity: downloading ? 0.6 : 1,
                    }}
                  >
                    {downloading ? 'Downloading...' : 'Download receipt file'}
                  </button>
                </div>
              )}

              <h3 style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-warm-grey)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                Items ({selected.lines?.length || 0})
              </h3>

              {(selected.lines?.length || 0) === 0 ? (
                <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', fontSize: '0.9375rem', marginBottom: '1rem' }}>
                  No items yet. OCR is not available — add items manually below.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                  {selected.lines!.map(line => (
                    <div
                      key={line.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.75rem',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--color-warm-cream)',
                        border: '1px solid var(--color-soft-sage)',
                      }}
                    >
                      <div>
                        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', margin: 0, fontSize: '0.9375rem' }}>
                          {line.product_name || line.product_id}
                          {line.corrected && <span style={{ color: 'var(--color-muted-orange)', marginLeft: '0.5rem', fontSize: '0.75rem' }}>corrected</span>}
                        </p>
                        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', margin: 0, fontSize: '0.8125rem' }}>
                          {line.quantity} {line.unit} · {line.extracted_unit_price}/unit · total {line.extracted_total_price}
                        </p>
                      </div>
                      {selected.status !== 'confirmed' && (
                        <button
                          onClick={() => handleCorrectLine(line.id, line.quantity)}
                          style={{
                            padding: '0.375rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--color-deep-green)',
                            color: 'var(--color-deep-green)',
                            fontFamily: 'var(--font-body)',
                            fontSize: '0.8125rem',
                          }}
                        >
                          Correct
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selected.status !== 'confirmed' && (
                <div style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-soft-sage)',
                  marginBottom: '1rem',
                }}>
                  <h3 style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-dark-brown)', marginBottom: '0.5rem' }}>
                    Add item manually
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <select
                      value={lineProductId}
                      onChange={e => setLineProductId(e.target.value)}
                      style={{
                        padding: '0.625rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--color-soft-sage)',
                        fontFamily: 'var(--font-body)',
                        fontSize: '0.9375rem',
                        backgroundColor: 'white',
                      }}
                    >
                      <option value="">Select a product...</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name}{p.brand ? ` (${p.brand})` : ''}</option>
                      ))}
                    </select>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Quantity"
                        value={lineQuantity}
                        onChange={e => setLineQuantity(e.target.value)}
                        style={{
                          flex: 1,
                          padding: '0.625rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--color-soft-sage)',
                          fontFamily: 'var(--font-body)',
                          fontSize: '0.9375rem',
                        }}
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Unit price (optional)"
                        value={lineUnitPrice}
                        onChange={e => setLineUnitPrice(e.target.value)}
                        style={{
                          flex: 1,
                          padding: '0.625rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--color-soft-sage)',
                          fontFamily: 'var(--font-body)',
                          fontSize: '0.9375rem',
                        }}
                      />
                      <button
                        onClick={handleAddLine}
                        disabled={addingLine || !lineProductId}
                        style={{
                          padding: '0.625rem 1rem',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--color-deep-green)',
                          color: 'white',
                          fontFamily: 'var(--font-body)',
                          fontWeight: 600,
                          cursor: addingLine || !lineProductId ? 'not-allowed' : 'pointer',
                          opacity: addingLine || !lineProductId ? 0.6 : 1,
                        }}
                      >
                        {addingLine ? 'Adding...' : 'Add'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {selected.status === 'completed' && (
                <button
                  onClick={handleConfirm}
                  disabled={confirming}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--color-deep-green)',
                    color: 'white',
                    fontFamily: 'var(--font-body)',
                    fontWeight: 600,
                    fontSize: '1rem',
                    cursor: confirming ? 'not-allowed' : 'pointer',
                    opacity: confirming ? 0.6 : 1,
                  }}
                >
                  {confirming ? 'Confirming receipt...' : 'Confirm receipt — create purchase'}
                </button>
              )}

              {selected.status !== 'completed' && selected.status !== 'confirmed' && (
                <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', fontSize: '0.875rem' }}>
                  {selected.status === 'uploaded'
                    ? 'Upload a file or add items manually to complete this receipt.'
                    : 'Receipt is processing. Add or correct items to complete it.'}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}