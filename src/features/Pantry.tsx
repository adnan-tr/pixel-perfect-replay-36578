import { useAuth } from '../contexts/AuthContext';
import { pantryAPI, InventoryItemResponse, ManualPantryItemCreate } from '../services/api';
import { useNotification } from '../contexts/NotificationContext';
import { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { Plus, Camera, Search, Package, ChevronRight } from 'lucide-react';
import { Panel, EmptyInventory, SuggestionUnavailable, Unavailable, Status, Modal } from '../components/grocery/Shared';
import pantryPhoto from '../assets/pantry-still-life.png.asset.json';
import { BrandHeader } from '../components/grocery/BrandHeader';

const TRACKING_MODES = ['exact', 'level', 'list_only'] as const;

interface EditItemState {
  open: boolean;
  item: InventoryItemResponse | null;
  lowStockThreshold: string;
  nearestExpiryDate: string;
  lastVerifiedAt: string;
  isSubmitting: boolean;
  error: string | null;
}

interface AddItemState {
  open: boolean;
  name: string;
  brand: string;
  barcode: string;
  baseUnit: string;
  trackingMode: 'exact' | 'level' | 'list_only';
  quantity: string;
  level: string;
  isPresent: boolean;
  isSubmitting: boolean;
  error: string | null;
}

export default function Pantry() {
  const { user, household } = useAuth();
  const [items, setItems] = useState<InventoryItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const householdData = household.household;
  const householdRole = household.householdRole;
  const householdId = householdData?.id;

  useEffect(() => {
    if (!householdId) { setLoading(false); return; }
    
    const fetchPantry = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await pantryAPI.list(
          householdId,
          50,
          0,
          lowStockOnly || undefined,
          activeFilter || undefined
        );
        setItems(data.data);
      } catch (e: any) {
        setError(e.message || 'Failed to load pantry');
      } finally {
        setLoading(false);
      }
    };

    fetchPantry();
  }, [householdId, lowStockOnly, activeFilter]);

  const filteredItems = items.filter(item => 
    item.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.product_brand && item.product_brand.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const [editState, setEditState] = useState<EditItemState>({
    open: false,
    item: null,
    lowStockThreshold: '',
    nearestExpiryDate: '',
    lastVerifiedAt: '',
    isSubmitting: false,
    error: null,
  });

  const [addState, setAddState] = useState<AddItemState>({
    open: false,
    name: '',
    brand: '',
    barcode: '',
    baseUnit: 'piece',
    trackingMode: 'exact',
    quantity: '',
    level: 'out',
    isPresent: false,
    isSubmitting: false,
    error: null,
  });

  const { loadNotifications } = useNotification();

  const openEdit = (item: InventoryItemResponse) => {
    setEditState({
      open: true,
      item,
      lowStockThreshold: item.low_stock_threshold || '',
      nearestExpiryDate: item.nearest_expiry_date ? item.nearest_expiry_date.split('T')[0] ?? '' : '',
      lastVerifiedAt: item.last_verified_at ? item.last_verified_at.split('T')[0] ?? '' : '',
      isSubmitting: false,
      error: null,
    });
  };

  const closeEdit = () => {
    if (!editState.isSubmitting) {
      setEditState(prev => ({ ...prev, open: false, item: null }));
    }
  };

  const handleEditChange = (field: keyof EditItemState, value: string) => {
    setEditState(prev => ({ ...prev, [field]: value }));
  };

  const validateThreshold = (value: string): boolean => {
    if (!value) return true;
    if (!/^\d+%?$/.test(value)) return false;
    return true;
  };

  const validateDate = (value: string): boolean => {
    if (!value) return true;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(value)) return false;
    const date = new Date(value);
    return !isNaN(date.getTime());
  };

  const handleSaveEdit = async () => {
    if (!editState.item || !householdId) return;
    
    if (!validateThreshold(editState.lowStockThreshold) || 
        !validateDate(editState.nearestExpiryDate) || 
        !validateDate(editState.lastVerifiedAt)) {
      setEditState(prev => ({ ...prev, error: 'Please use valid values (e.g., "30%" for threshold, YYYY-MM-DD for dates)' }));
      return;
    }

    setEditState(prev => ({ ...prev, isSubmitting: true, error: null }));

    try {
      const updateData: Partial<InventoryItemResponse> = {};
      if (editState.lowStockThreshold) updateData.low_stock_threshold = editState.lowStockThreshold;
      if (editState.nearestExpiryDate) updateData.nearest_expiry_date = editState.nearestExpiryDate;
      if (editState.lastVerifiedAt) updateData.last_verified_at = editState.lastVerifiedAt;

      await pantryAPI.update(householdId, editState.item.id, updateData);
      
      const data = await pantryAPI.list(householdId, 50, 0, lowStockOnly || undefined, activeFilter || undefined);
      setItems(data.data);
      
      await loadNotifications(householdId);
      
      setEditState(prev => ({ ...prev, open: false, item: null, isSubmitting: false }));
    } catch (e: any) {
      setEditState(prev => ({ ...prev, error: e.message || 'Failed to update item', isSubmitting: false }));
    }
  };

  const openAddItem = () => {
    setAddState({
      open: true,
      name: '',
      brand: '',
      barcode: '',
      baseUnit: 'piece',
      trackingMode: 'exact',
      quantity: '',
      level: 'out',
      isPresent: false,
      isSubmitting: false,
      error: null,
    });
  };

  const closeAddItem = () => {
    if (!addState.isSubmitting) {
      setAddState(prev => ({ ...prev, open: false }));
    }
  };

  const handleAddChange = (field: keyof AddItemState, value: string | boolean) => {
    setAddState(prev => ({ ...prev, [field]: value }));
  };

  const handleAddItem = async () => {
    if (!householdId || !addState.name) return;

    const payload: ManualPantryItemCreate = {
      name: addState.name,
      ...(addState.brand ? { brand: addState.brand } : {}),
      ...(addState.barcode ? { barcode: addState.barcode } : {}),
      base_unit: addState.baseUnit,
      tracking_mode: addState.trackingMode,
      source_type: 'manual',
    };

    if (addState.trackingMode === 'exact' && addState.quantity) {
      payload.quantity = addState.quantity;
    } else if (addState.trackingMode === 'level') {
      payload.level = addState.level;
    } else if (addState.trackingMode === 'list_only') {
      payload.is_present = addState.isPresent;
    }

    setAddState(prev => ({ ...prev, isSubmitting: true, error: null }));

    try {
      await pantryAPI.createManual(householdId, payload);
      const data = await pantryAPI.list(householdId, 50, 0, lowStockOnly || undefined, activeFilter || undefined);
      setItems(data.data);
      await loadNotifications(householdId);
      setAddState(prev => ({ ...prev, open: false, name: '', brand: '', barcode: '' }));
    } catch (e: any) {
      setAddState(prev => ({ ...prev, error: e.message || 'Failed to create item', isSubmitting: false }));
    }
  };

  const totalItems = items.length;
  const lowStockCount = items.filter(i => i.is_low_stock).length;
  const expiryCount = items.filter(i => i.nearest_expiry_date && new Date(i.nearest_expiry_date).getTime() < Date.now()+7*86400000).length;
  return <main className="g-page pantry-page"><BrandHeader/><section className="pantry-intro"><img src={pantryPhoto.url} alt="Glass pantry jars with pasta, oats, rice and fresh basil" fetchPriority="high"/><div><span className="eyebrow">EVERYTHING IN ITS PLACE</span><h1>Pantry</h1><p>Keep track of what you have,<br/>stay organized, and get smart<br/>suggestions from GroceryAI.</p></div></section><Panel className="inventory-stats"><div className="stat-icon"><Package size={30}/></div><div><strong>{householdId?totalItems:'—'}</strong><span>Items in Pantry</span></div><div><strong className="orange">{householdId?lowStockCount:'—'}</strong><span>Running Low</span></div><div><strong className="red">{householdId?expiryCount:'—'}</strong><span>Near Expiry</span></div></Panel><div className="pantry-search"><Search size={22}/><input aria-label="Search your pantry" placeholder='Search your pantry (e.g. “milk”, “tomatoes”)' value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} disabled={!householdId}/></div><div className="filter-row"><button className={!activeFilter?'filter active':'filter'} onClick={()=>setActiveFilter(null)} disabled={!householdId}>All</button>{TRACKING_MODES.map(mode=><button key={mode} className={activeFilter===mode?'filter active':'filter'} disabled={!householdId} onClick={()=>setActiveFilter(activeFilter===mode?null:mode)}>{mode.replace('_',' ')}</button>)}<button className={lowStockOnly?'filter active':'filter'} disabled={!householdId} onClick={()=>setLowStockOnly(!lowStockOnly)}>Low Stock Only</button></div>{loading?<Panel><p role="status">Loading inventory…</p></Panel>:error?<Panel><p className="error-message" role="alert">{error}</p></Panel>:!householdId?<Panel><Unavailable title="Pantry not connected" description="Your real inventory, quantities, and expiry information will appear here once the application service is connected."/></Panel>:!filteredItems.length?<Panel><EmptyInventory title={searchTerm||activeFilter||lowStockOnly?'No items match your filters':'Your pantry is empty'} description={searchTerm||activeFilter||lowStockOnly?'Try adjusting your search or filters.':'Add items manually or upload a receipt to get started.'}/></Panel>:<div className="inventory-list">{filteredItems.map(item=><button className="inventory-row" key={item.id} onClick={()=>openEdit(item)}><div className="product-symbol"><Package size={28}/></div><div className="product-info"><strong>{item.product_name}</strong><span>{item.product_tracking_mode==='exact'?`${item.quantity||'0'} ${item.product_base_unit}`:item.product_tracking_mode==='level'?item.level:item.is_present?'Present':'Not present'}</span>{item.product_brand&&<small>{item.product_brand}</small>}</div><div className="item-status">{item.nearest_expiry_date&&new Date(item.nearest_expiry_date).getTime()<Date.now()+7*86400000?<Status status="expiry">Expires {item.nearest_expiry_date.split('T')[0]}</Status>:item.is_low_stock?<Status status="low">Running low</Status>:<Status status="stocked">Well stocked</Status>}{item.last_verified_at&&<small>Verified {item.last_verified_at.split('T')[0]}</small>}</div><ChevronRight size={22}/></button>)}</div>}<div className="pantry-actions"><button className="g-button" disabled={!householdId} onClick={openAddItem}><Plus size={23}/> Add Item Manually</button><Link className="g-button orange-outline" to="/receipts"><Camera size={23}/> Scan Receipt</Link></div><p className="helper">Receipt upload and review are supported. Automatic scanning is not connected.</p><SuggestionUnavailable/>
  <Modal open={editState.open} onClose={closeEdit} title={`Edit ${editState.item?.product_name||'item'}`} description="Update the item’s stock threshold, expiry date, and verification information."><div className="form-fields">{editState.error&&<p role="alert" className="error-message">{editState.error}</p>}<label>Low Stock Threshold<input value={editState.lowStockThreshold} onChange={e=>handleEditChange('lowStockThreshold',e.target.value)} placeholder="e.g. 30%" disabled={editState.isSubmitting}/></label><label>Nearest Expiry Date<input type="date" value={editState.nearestExpiryDate} onChange={e=>handleEditChange('nearestExpiryDate',e.target.value)} disabled={editState.isSubmitting}/></label><label>Last Verified At<input type="date" value={editState.lastVerifiedAt} onChange={e=>handleEditChange('lastVerifiedAt',e.target.value)} disabled={editState.isSubmitting}/></label><div className="form-actions"><button className="g-button secondary" onClick={closeEdit} disabled={editState.isSubmitting}>Cancel</button><button className="g-button" onClick={()=>void handleSaveEdit()} disabled={editState.isSubmitting}>{editState.isSubmitting?'Saving…':'Save'}</button></div></div></Modal>
  <Modal open={addState.open} onClose={closeAddItem} title="Add Item Manually" description="Add an item using your existing household inventory workflow."><div className="form-fields">{addState.error&&<p className="error-message" role="alert">{addState.error}</p>}<label>Product Name<input value={addState.name} onChange={e=>handleAddChange('name',e.target.value)} disabled={addState.isSubmitting} required/></label><div className="form-columns"><label>Brand<input value={addState.brand} onChange={e=>handleAddChange('brand',e.target.value)} disabled={addState.isSubmitting}/></label><label>Barcode<input value={addState.barcode} onChange={e=>handleAddChange('barcode',e.target.value)} disabled={addState.isSubmitting}/></label></div><label>Base Unit<input value={addState.baseUnit} onChange={e=>handleAddChange('baseUnit',e.target.value)} disabled={addState.isSubmitting}/></label><label>Tracking Mode<select value={addState.trackingMode} onChange={e=>handleAddChange('trackingMode',e.target.value)} disabled={addState.isSubmitting}>{TRACKING_MODES.map(m=><option value={m} key={m}>{m.replace('_',' ')}</option>)}</select></label>{addState.trackingMode==='exact'?<label>Quantity<input type="number" value={addState.quantity} onChange={e=>handleAddChange('quantity',e.target.value)} disabled={addState.isSubmitting}/></label>:addState.trackingMode==='level'?<label>Stock level<select value={addState.level} onChange={e=>handleAddChange('level',e.target.value)} disabled={addState.isSubmitting}>{['out','low','medium','high'].map(l=><option key={l}>{l}</option>)}</select></label>:<label className="checkbox-label"><input type="checkbox" checked={addState.isPresent} onChange={e=>handleAddChange('isPresent',e.target.checked)} disabled={addState.isSubmitting}/> Item is present</label>}<div className="form-actions"><button className="g-button secondary" onClick={closeAddItem} disabled={addState.isSubmitting}>Cancel</button><button className="g-button" onClick={()=>void handleAddItem()} disabled={addState.isSubmitting||!addState.name}>{addState.isSubmitting?'Creating…':'Create'}</button></div></div></Modal></main>;
}
