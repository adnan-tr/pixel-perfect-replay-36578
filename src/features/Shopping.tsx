import { useAuth } from '../contexts/AuthContext';
import {
  shoppingAPI,
  purchaseAPI,
  productAPI,
  ShoppingListResponse,
  ShoppingListItemResponse,
  HouseholdProduct,
  ShoppingSuggestion,
} from '../services/api';
import { useState, useEffect } from 'react';
import { Card, ShoppingItemRow, ProgressRing } from '../components/grocery';
import { BrandHeader } from '../components/grocery/BrandHeader';

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `purchase-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function Shopping() {
  const { household } = useAuth();
  const [lists, setLists] = useState<ShoppingListResponse[]>([]);
  const [activeList, setActiveList] = useState<ShoppingListResponse | null>(null);
  const [items, setItems] = useState<ShoppingListItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [newListName, setNewListName] = useState('');
  const [creating, setCreating] = useState(false);
  const [addBusy, setAddBusy] = useState(false);

  const [suggestions, setSuggestions] = useState<ShoppingSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);
  const [addSuggestionsBusy, setAddSuggestionsBusy] = useState(false);
  const [addSuggestionsSuccess, setAddSuggestionsSuccess] = useState<string | null>(null);

  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedItemsForPurchase, setSelectedItemsForPurchase] = useState<Record<string, boolean>>({});
  const [merchantName, setMerchantName] = useState('');
  const [purchaseBusy, setPurchaseBusy] = useState(false);

  const householdId = household.household?.id;

  useEffect(() => {
    if (!householdId) return;

    const fetchLists = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await shoppingAPI.lists(householdId);
        setLists(data.data);
        const firstActive = data.data.find(l => l.is_active) || data.data[0] || null;
        setActiveList(firstActive);
      } catch (e: any) {
        setError(e.message || 'Failed to load shopping lists');
      } finally {
        setLoading(false);
      }
    };

    fetchLists();
  }, [householdId]);

  useEffect(() => {
    if (!householdId || !activeList) {
      setItems([]);
      return;
    }

    const fetchItems = async () => {
      setItemsLoading(true);
      try {
        const data = await shoppingAPI.get(householdId, activeList.id);
        setItems(data.data.items);
        setActiveList(prev => prev ? { ...prev, item_count: data.data.items.length } : prev);
      } catch (e: any) {
        setError(e.message || 'Failed to load list items');
      } finally {
        setItemsLoading(false);
      }
    };

    fetchItems();
  }, [householdId, activeList?.id]);

  useEffect(() => {
    if (!householdId) return;

    const fetchSuggestions = async () => {
      setSuggestionsLoading(true);
      setSuggestionsError(null);
      try {
        const data = await shoppingAPI.getSuggestions(householdId);
        setSuggestions(data.data);
      } catch (e: any) {
        setSuggestionsError(e.message || 'Failed to load shopping suggestions');
      } finally {
        setSuggestionsLoading(false);
      }
    };

    fetchSuggestions();
  }, [householdId]);

  const refreshItems = async () => {
    if (!householdId || !activeList) return;
    try {
      const data = await shoppingAPI.get(householdId, activeList.id);
      setItems(data.data.items);
    } catch (e) {
      console.error('Failed to refresh items:', e);
    }
  };

  const refreshSuggestions = async () => {
    if (!householdId) return;
    try {
      const data = await shoppingAPI.getSuggestions(householdId);
      setSuggestions(data.data);
    } catch (e) {
      console.error('Failed to refresh suggestions:', e);
    }
  };

  const handleCreateList = async () => {
    if (!householdId || !newListName.trim()) return;
    setCreating(true);
    try {
      const data = await shoppingAPI.create(householdId, newListName.trim());
      setLists(prev => [data.data, ...prev]);
      setActiveList(data.data);
      setNewListName('');
    } catch (e: any) {
      setError(e.message || 'Failed to create shopping list');
    } finally {
      setCreating(false);
    }
  };

  const handleAddItem = async () => {
    if (!householdId || !activeList || !newItemName.trim()) return;
    setAddBusy(true);
    try {
      await shoppingAPI.addItem(householdId, activeList.id, undefined, newItemName.trim());
      setNewItemName('');
      await refreshItems();
    } catch (e: any) {
      setError(e.message || 'Failed to add item');
    } finally {
      setAddBusy(false);
    }
  };

  const handleAddSuggestions = async () => {
    if (!householdId || !activeList || addSuggestionsBusy) return;
    setAddSuggestionsBusy(true);
    setAddSuggestionsSuccess(null);
    setSuggestionsError(null);
    try {
      const result = await shoppingAPI.addSuggestions(householdId, activeList.id);
      setAddSuggestionsSuccess(`${result.message}`);
      await refreshItems();
      await refreshSuggestions();
    } catch (e: any) {
      setSuggestionsError(e.message || 'Failed to add suggestions');
    } finally {
      setAddSuggestionsBusy(false);
    }
  };

  const handleMarkAsPurchased = (item: ShoppingListItemResponse) => {
    setSelectedItemsForPurchase(prev => ({
      ...prev,
      [item.id]: !prev[item.id],
    }));
  };

  const handleConfirmPurchase = async () => {
    if (!householdId || !activeList || !merchantName.trim()) return;

    const selectedItemIds = Object.entries(selectedItemsForPurchase)
      .filter(([_, checked]) => checked)
      .map(([id]) => id);

    if (selectedItemIds.length === 0) return;

    setPurchaseBusy(true);
    try {
      const itemsToPurchase = items.filter(i => selectedItemIds.includes(i.id));
      
      const lines = itemsToPurchase.map(item => ({
        product_id: item.product_id || 'custom',
        quantity: item.quantity,
        unit: item.unit || 'piece',
        unit_price: '0',
        total_price: '0',
      }));

      const idempotencyKey = makeIdempotencyKey();
      
      const result = await purchaseAPI.create(householdId, {
        purchase_datetime: new Date().toISOString(),
        merchant_name: merchantName,
        currency: household.household?.currency || 'TRY',
        lines,
      }, idempotencyKey);

      selectedItemIds.forEach(itemId => {
        shoppingAPI.updateItem(householdId, activeList.id, itemId, { status: 'fulfilled' });
      });

      await refreshItems();
      setShowPurchaseModal(false);
      setMerchantName('');
      setSelectedItemsForPurchase({});
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to record purchase');
    } finally {
      setPurchaseBusy(false);
    }
  };

  const activeItems = items.filter(i => i.status === 'active' || i.status === 'in_cart');
  const inCartItems = items.filter(i => i.status === 'in_cart');
  const completedItems = items.filter(i => i.status === 'fulfilled');
  const completedCount = inCartItems.length + completedItems.length;
  const progress = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const handleToggleItem = async (item: ShoppingListItemResponse) => {
    if (!householdId || !activeList || item.status === 'fulfilled') return;
    const newStatus = item.status === 'in_cart' ? 'active' : 'in_cart';
    try {
      await shoppingAPI.updateItem(householdId, activeList.id, item.id, { status: newStatus });
      await refreshItems();
    } catch (e: any) {
      setError(e.message || 'Failed to update item');
    }
  };

  const handleDeleteItem = async (item: ShoppingListItemResponse) => {
    if (!householdId || !activeList) return;
    try {
      await shoppingAPI.removeItem(householdId, activeList.id, item.id);
      await refreshItems();
    } catch (e: any) {
      setError(e.message || 'Failed to remove item');
    }
  };

  if (loading) {
    return (
      <main className="main-content" style={{ padding: '1rem', paddingTop: '60px' }}>
        <BrandHeader />
        <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-brown)', margin: '1rem 0' }}>Shopping</h1>
        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>Loading shopping lists...</p>
      </main>
    );
  }

  if (!householdId) {
    return (
      <main className="main-content" style={{ padding: '1rem', paddingTop: '60px' }}>
        <BrandHeader />
        <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-brown)', margin: '1rem 0' }}>Shopping</h1>
        <div style={{
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'var(--color-soft-sage)',
          borderRadius: 'var(--radius-lg)',
          marginTop: '1rem',
        }}>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)' }}>
            Create a household first to manage shopping lists.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content" style={{ padding: '1rem', paddingTop: '60px', paddingBottom: '60px', maxWidth: '100%', overflowX: 'hidden' }}>
      <BrandHeader />
      
      {error && (
        <p role="alert" style={{ fontFamily: 'var(--font-body)', color: 'var(--color-muted-orange)', marginBottom: '1rem' }}>
          {error}
        </p>
      )}

      {lists.length === 0 ? (
        <>
          <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-brown)', marginBottom: '1rem' }}>Shopping</h1>
          <Card>
            <div style={{
              padding: '2rem',
              textAlign: 'center',
            }}>
              <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', marginBottom: '1rem' }}>
                No shopping lists yet
              </p>
              <input
                type="text"
                placeholder="List name (e.g. Weekly groceries)"
                value={newListName}
                onChange={e => setNewListName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateList()}
                style={{
                  width: '100%',
                  maxWidth: '400px',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-soft-sage)',
                  fontFamily: 'var(--font-body)',
                  fontSize: '1rem',
                  marginBottom: '0.5rem',
                }}
              />
              <button
                onClick={handleCreateList}
                disabled={creating || !newListName.trim()}
                style={{
                  padding: '0.75rem 1.5rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-deep-green)',
                  color: 'white',
                  fontFamily: 'var(--font-body)',
                  fontWeight: 600,
                  fontSize: '1rem',
                  cursor: creating || !newListName.trim() ? 'not-allowed' : 'pointer',
                  opacity: creating || !newListName.trim() ? 0.6 : 1,
                }}
              >
                {creating ? 'Creating...' : 'Create List'}
              </button>
            </div>
          </Card>
        </>
      ) : (
        <>
          {activeList && (
            <>
              <Card style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-brown)', fontSize: '1.125rem', margin: 0 }}>
                    {activeList.name}
                  </h2>
                  <ProgressRing 
                    percentage={progress} 
                    size="sm"
                    label={`${completedCount}/${items.length} items`}
                  />
                </div>
                <div style={{ height: '8px', backgroundColor: 'var(--color-soft-sage)', borderRadius: '4px', overflow: 'hidden', marginBottom: '1rem' }}>
                  <div style={{
                    height: '100%',
                    width: `${progress}%`,
                    backgroundColor: 'var(--color-deep-green)',
                    transition: 'width 0.3s ease',
                  }} />
                </div>
              </Card>

              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <input
                  type="text"
                  placeholder="Add an item..."
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddItem()}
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
                  onClick={() => setShowPurchaseModal(true)}
                  disabled={activeItems.length === 0}
                  style={{
                    padding: '0.75rem 1.25rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: activeItems.length > 0 ? 'var(--color-deep-green)' : 'var(--color-soft-sage)',
                    color: 'white',
                    fontFamily: 'var(--font-body)',
                    fontWeight: 600,
                    cursor: activeItems.length > 0 ? 'pointer' : 'not-allowed',
                    opacity: activeItems.length > 0 ? 1 : 0.6,
                  }}
                >
                  Mark as purchased
                </button>
              </div>

              {itemsLoading ? (
                <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>Loading items...</p>
              ) : items.length === 0 ? (
                <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', textAlign: 'center', padding: '1rem 0' }}>
                  This list is empty. Add your first item above.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {activeItems.map(item => (
                    <ShoppingItemRow
                      key={item.id}
                      id={item.id}
                      name={item.product_name || 'Unknown item'}
                      brand={item.product_brand ?? null}
                      quantity={item.quantity || '1'}
                      unit={item.unit || 'piece'}
                      checked={item.status === 'in_cart'}
                      completed={false}
                      onToggle={() => handleToggleItem(item)}
                      onDelete={() => handleDeleteItem(item)}
                      status={'active' as 'active' | 'in_cart' | 'fulfilled'}
                    />
                  ))}

                  {completedItems.length > 0 && (
                    <>
                      <h3 style={{
                        fontFamily: 'var(--font-body)',
                        color: 'var(--color-warm-grey)',
                        fontSize: '0.875rem',
                        marginTop: '0.75rem',
                        marginBottom: '0.25rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}>
                        Completed ({completedItems.length})
                      </h3>
                      {completedItems.map(item => (
                        <ShoppingItemRow
                          key={item.id}
                          id={item.id}
                          name={item.product_name || 'Unknown item'}
                          brand={item.product_brand ?? null}
                          quantity={item.quantity || '1'}
                          unit={item.unit || 'piece'}
                          checked={true}
                          completed={true}
                          onToggle={() => {}}
                          onDelete={() => {}}
                          status="fulfilled"
                        />
                      ))}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}

      {showPurchaseModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: 'var(--radius-lg)',
            padding: '1.5rem',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto',
          }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-brown)', margin: '0 0 1rem 0' }}>
              Confirm Purchase
            </h2>
            {activeItems.length > 0 ? (
              <>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', display: 'block', marginBottom: '0.5rem' }}>
                    Select items to purchase
                  </label>
                  {activeItems.map(item => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 0',
                        borderBottom: '1px solid var(--color-soft-sage)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={!!selectedItemsForPurchase[item.id]}
                        onChange={() => handleMarkAsPurchased(item)}
                        style={{ accentColor: 'var(--color-deep-green)' }}
                      />
                      <label style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', cursor: 'pointer', flex: 1 }}>
                        {item.product_name} ({item.quantity} {item.unit})
                      </label>
                      <button
                        role="button"
                        onClick={() => handleMarkAsPurchased({} as ShoppingListItemResponse)}
                        style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: 'var(--radius-sm)',
                          border: 'none',
                          background: 'none',
                          color: 'var(--color-muted-orange)',
                          fontFamily: 'var(--font-body)',
                          fontSize: '0.875rem',
                          cursor: 'pointer',
                        }}
                      >
                        Mark as purchased
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', display: 'block', marginBottom: '0.5rem' }}>
                    Store / Merchant
                  </label>
                  <input
                    type="text"
                    placeholder="Enter store name"
                    value={merchantName}
                    onChange={e => setMerchantName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--color-soft-sage)',
                      fontFamily: 'var(--font-body)',
                      fontSize: '1rem',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => setShowPurchaseModal(false)}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--color-soft-sage)',
                      backgroundColor: 'white',
                      fontFamily: 'var(--font-body)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmPurchase}
                    disabled={purchaseBusy || !merchantName.trim() || Object.values(selectedItemsForPurchase).every(v => !v)}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: Object.values(selectedItemsForPurchase).every(v => !v) ? 'var(--color-soft-sage)' : 'var(--color-deep-green)',
                      color: 'white',
                      fontFamily: 'var(--font-body)',
                      fontWeight: 600,
                      cursor: Object.values(selectedItemsForPurchase).every(v => !v) ? 'not-allowed' : 'pointer',
                      opacity: Object.values(selectedItemsForPurchase).every(v => !v) ? 0.6 : 1,
                    }}
                  >
                    {purchaseBusy ? 'Recording...' : 'Confirm purchase'}
                  </button>
                </div>
              </>
            ) : (
              <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', textAlign: 'center' }}>
                No active items to purchase.
              </p>
            )}
          </div>
        </div>
      )}

      <section style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-deep-brown)', margin: '0 0 1rem 0' }}>
          Shopping Suggestions
        </h2>
        <Card>
          {suggestionsError && (
            <p role="alert" style={{ fontFamily: 'var(--font-body)', color: 'var(--color-muted-orange)', marginBottom: '0.5rem' }}>
              {suggestionsError}
            </p>
          )}
          {addSuggestionsSuccess && (
            <p role="status" style={{ fontFamily: 'var(--font-body)', color: 'var(--color-deep-green)', marginBottom: '0.5rem' }}>
              {addSuggestionsSuccess}
            </p>
          )}
          {suggestionsLoading ? (
            <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)' }}>Loading suggestions...</p>
          ) : suggestions.length === 0 ? (
            <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', textAlign: 'center', padding: '1rem 0' }}>
              No shopping suggestions at this time. Everything looks good!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <p style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', marginBottom: '0.5rem' }}>
                {suggestions.length} suggestion{suggestions.length === 1 ? '' : 's'}
              </p>
              {suggestions.map(suggestion => {
                const isLowStock = suggestion.reason === 'low_stock';
                return (
                  <div
                    key={suggestion.inventory_id}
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
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-body)', color: 'var(--color-dark-brown)', fontWeight: 500 }}>
                        {suggestion.product_name}
                      </div>
                      <div style={{ fontFamily: 'var(--font-body)', color: 'var(--color-warm-grey)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        {isLowStock ? (
                          <>
                            <span style={{ color: 'var(--color-muted-orange)' }}>⚠ Low stock</span>
                            {suggestion.low_stock_threshold && (
                              <span> • Threshold: {suggestion.low_stock_threshold}</span>
                            )}
                            {suggestion.quantity_needed && suggestion.quantity_needed !== '0' && (
                              <span> • {suggestion.quantity_needed} {activeList?.id ? 'need to buy' : 'needed'}</span>
                            )}
                          </>
                        ) : (
                          <>
                            <span style={{ color: 'var(--color-muted-orange)' }}>📅 Near expiry</span>
                            {suggestion.nearest_expiry_date && (
                              <span> • Expires {formatDate(suggestion.nearest_expiry_date)}</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      disabled={addSuggestionsBusy}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--color-deep-green)',
                        backgroundColor: addSuggestionsBusy ? 'var(--color-soft-sage)' : 'white',
                        color: 'var(--color-deep-green)',
                        fontFamily: 'var(--font-body)',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        cursor: addSuggestionsBusy ? 'not-allowed' : 'pointer',
                      }}
                      onClick={() => handleAddSuggestions()}
                    >
                      {addSuggestionsBusy ? 'Adding...' : 'Add to List'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </section>
    </main>
  );
}