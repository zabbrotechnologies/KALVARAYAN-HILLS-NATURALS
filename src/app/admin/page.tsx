'use client';

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'customers' | 'bookings' | 'subscribers';

const DATE_FILTERS = ['Today', '7 Days', '30 Days', '1 Year'] as const;
const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refund_initiated',
  'refunded',
] as const;

interface Stats {
  revenue_cents: number;
  orders_count: number;
  active_orders_count: number;
  pending_count: number;
  customers_count: number;
  products_count: number;
  bookings_count: number;
  subscribers_count: number;
}

interface AdminProduct {
  id: number;
  slug: string;
  name: string;
  category: string;
  description?: string;
  price_cents: number;
  original_price_cents?: number | null;
  stock?: number;
  badge?: string | null;
  featured?: boolean;
  image_url: string;
}

interface OrderItemLine {
  slug?: string;
  name?: string;
  category?: string;
  price_cents?: number;
  quantity?: number;
  image_url?: string;
}

interface AdminOrder {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address?: string;
  city?: string;
  postal_code?: string;
  payment_method?: string;
  promo_code?: string | null;
  subtotal_cents?: number;
  discount_cents?: number;
  shipping_cents?: number;
  total_cents: number;
  status: string;
  items?: OrderItemLine[];
  created_at: string;
}

interface AdminCustomer {
  id: number;
  name: string;
  email: string;
  role: string;
  orders_count: number;
  total_spend_cents: number;
  created_at: string;
}

interface AdminBooking {
  id: number;
  name: string;
  email: string;
  service: string;
  preferred_date?: string | null;
  notes?: string;
  status: string;
  created_at?: string;
}

interface AdminSubscriber {
  id: number;
  email: string;
  created_at: string;
}

const EMPTY_PRODUCT_FORM = {
  name: '',
  category: 'Honey Jars',
  description: '',
  price: '100',
  originalPrice: '',
  stock: '25',
  badge: '',
  featured: false,
  image_url: '/images/img-01.jpeg',
};

const formatMoney = (cents?: number | null) =>
  `$${((Number(cents) || 0) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusBadgeStyle = (status: string): React.CSSProperties => {
  const s = status.toLowerCase();
  if (s === 'delivered' || s === 'completed' || s === 'confirmed') {
    return { background: '#e8f5e9', color: '#1b5e20', border: '1px solid #c8e6c9' };
  }
  if (s === 'shipped' || s === 'processing') {
    return { background: '#e3f2fd', color: '#0d47a1', border: '1px solid #bbdefb' };
  }
  if (s === 'cancelled' || s === 'refunded') {
    return { background: '#ffebee', color: '#b71c1c', border: '1px solid #ffcdd2' };
  }
  return { background: '#fff8e1', color: '#8d6e00', border: '1px solid #ffecb3' };
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, token, loading, logout } = useAuth();
  const signingOutRef = useRef(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState<(typeof DATE_FILTERS)[number]>('30 Days');
  const [toast, setToast] = useState<string | null>(null);

  const [stats, setStats] = useState<Stats>({
    revenue_cents: 0,
    orders_count: 0,
    active_orders_count: 0,
    pending_count: 0,
    customers_count: 0,
    products_count: 0,
    bookings_count: 0,
    subscribers_count: 0,
  });
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [subscribers, setSubscribers] = useState<AdminSubscriber[]>([]);

  // Search / filters
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');

  // Product modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [ov, prod, ord, cust, book, sub] = await Promise.all([
        fetch(`/api/admin/overview?range=${encodeURIComponent(dateFilter)}`, { headers }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch('/api/products').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/orders', { headers }).then((r) => (r.ok ? r.json() : null)),
        fetch('/api/customers', { headers }).then((r) => (r.ok ? r.json() : null)),
        fetch('/api/bookings', { headers }).then((r) => (r.ok ? r.json() : null)),
        fetch('/api/subscribers', { headers }).then((r) => (r.ok ? r.json() : null)),
      ]);
      if (ov?.stats) setStats(ov.stats);
      if (prod?.data) setProducts(prod.data);
      if (ord?.data) setOrders(ord.data);
      if (cust?.data) setCustomers(cust.data);
      if (book?.data) setBookings(book.data);
      if (sub?.data) setSubscribers(sub.data);
    } catch {
      // silent
    }
  }, [token, dateFilter]);

  useEffect(() => {
    if (loading || signingOutRef.current) return;
    if (!user || user.role !== 'admin') {
      router.replace('/signin?role=admin');
      return;
    }
    loadAll();
  }, [user, loading, router, loadAll]);

  // Image file compression (matches maxywalk canvas compressor)
  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let { width, height } = img;
            const MAX = 800;
            if (width > height && width > MAX) {
              height *= MAX / width;
              width = MAX;
            } else if (height > MAX) {
              width *= MAX / height;
              height = MAX;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.src = String(ev.target?.result || '');
        };
        reader.readAsDataURL(file);
      });
      setForm((prev) => ({ ...prev, image_url: compressed }));
      showToast(`Image "${file.name}" compressed and ready.`);
    } catch {
      showToast('Could not process image file.');
    }
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setForm(EMPTY_PRODUCT_FORM);
    setModalOpen(true);
  };

  const openEditProduct = (p: AdminProduct) => {
    setEditingProduct(p);
    setForm({
      name: p.name || '',
      category: p.category || 'Hair Care',
      description: p.description || '',
      price: ((p.price_cents || 0) / 100).toFixed(2).replace(/\.00$/, ''),
      originalPrice: p.original_price_cents
        ? (p.original_price_cents / 100).toFixed(2).replace(/\.00$/, '')
        : '',
      stock: String(p.stock ?? 20),
      badge: p.badge || '',
      featured: Boolean(p.featured),
      image_url: p.image_url || '/images/img-03.jpeg',
    });
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProduct(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim(),
        price_cents: Math.round(Number(form.price) * 100),
        original_price_cents: form.originalPrice
          ? Math.round(Number(form.originalPrice) * 100)
          : null,
        stock: Math.max(0, Math.round(Number(form.stock) || 0)),
        badge: form.badge.trim() || null,
        featured: form.featured,
        image_url: form.image_url.trim() || '/images/img-03.jpeg',
      };

      const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Save failed');
      setModalOpen(false);
      showToast(editingProduct ? 'Product updated successfully!' : 'Product added successfully!');
      await loadAll();
    } catch {
      showToast('Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!token || !deleteTarget) return;
    const res = await fetch(`/api/products/${deleteTarget.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadAll();
    }
  };

  const handleOrderStatus = async (id: number, status: string) => {
    if (!token) return;
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Order status updated to "${status}".`);
      await loadAll();
    }
  };

  const handleDeleteOrder = async (order: AdminOrder) => {
    if (!token) return;
    const ok = window.confirm(`Permanently delete order ${order.order_number}?`);
    if (!ok) return;
    const res = await fetch(`/api/orders/${order.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast(`Order ${order.order_number} deleted.`);
      await loadAll();
    }
  };

  const handleBookingStatus = async (id: number, status: string) => {
    if (!token) return;
    const res = await fetch(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Booking marked as "${status}".`);
      await loadAll();
    }
  };

  // Dynamic category breakdown (Hair Care vs Skin Care)
  const categoryBreakdown = useMemo(() => {
    let hair = 0;
    let skin = 0;
    orders.forEach((o) => {
      (o.items || []).forEach((item) => {
        const qty = Number(item.quantity) || 1;
        const text = `${item.category || ''} ${item.name || ''}`.toLowerCase();
        if (text.includes('skin') || text.includes('serum') || text.includes('moistur') || text.includes('toner') || text.includes('polish')) {
          skin += qty;
        } else {
          hair += qty;
        }
      });
    });
    const total = hair + skin;
    if (total === 0) {
      return [
        { label: 'Hair Care', pct: 58, color: '#9c4f35' },
        { label: 'Skin Care', pct: 42, color: '#d6b885' },
      ];
    }
    return [
      { label: 'Hair Care', pct: Math.round((hair / total) * 100), color: '#9c4f35' },
      { label: 'Skin Care', pct: Math.round((skin / total) * 100), color: '#d6b885' },
    ];
  }, [orders]);

  const filteredProducts = products.filter((p) => {
    const q = productSearch.toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.toLowerCase();
    const matchQ =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_email.toLowerCase().includes(q) ||
      (o.city || '').toLowerCase().includes(q);
    const matchS = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    return matchQ && matchS;
  });

  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
  });

  if (loading || !user || user.role !== 'admin') {
    return <div style={{ minHeight: '100vh', background: '#f3f2ea' }} />;
  }

  const NAV_ITEMS: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'products', label: 'Products', count: products.length },
    { id: 'orders', label: 'Orders', count: orders.length },
    { id: 'customers', label: 'Customers', count: customers.length },
    { id: 'bookings', label: 'Bookings', count: bookings.length },
    { id: 'subscribers', label: 'Subscribers', count: subscribers.length },
  ];

  const renderSidebar = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#221b15', color: '#fff' }}>
      <div style={{ padding: '1.5rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', textDecoration: 'none', color: '#fff' }}>
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6a9ac4bf9872a8107fa552b8_lunera-logo-mark.svg"
            width={24}
            height={28}
            alt="Lunesa"
          />
          <span className="heading-style-5" style={{ color: '#fff', margin: 0 }}>Lunesa</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.4rem', cursor: 'pointer', display: sidebarOpen ? 'block' : 'none' }}
        >
          ×
        </button>
      </div>

      <div style={{ padding: '1rem 1.5rem 0.5rem' }}>
        <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.16em', color: '#d6b885', background: 'rgba(214,184,133,0.14)', padding: '0.25rem 0.65rem', borderRadius: '999px' }}>
          Admin Panel
        </span>
      </div>

      <nav style={{ flex: 1, padding: '0.75rem 0.75rem', display: 'grid', gap: '0.25rem', alignContent: 'start' }}>
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(false);
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
                textAlign: 'left',
                padding: '0.75rem 1rem',
                borderRadius: '0.65rem',
                border: 'none',
                borderLeft: active ? '3px solid #d6b885' : '3px solid transparent',
                background: active ? 'rgba(255,255,255,0.09)' : 'transparent',
                color: active ? '#fff' : 'rgba(255,255,255,0.68)',
                cursor: 'pointer',
                fontSize: '0.92rem',
                fontWeight: active ? 600 : 400,
              }}
            >
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span style={{ fontSize: '0.72rem', padding: '0.1rem 0.45rem', borderRadius: '999px', background: 'rgba(255,255,255,0.12)', color: '#d6b885' }}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'grid', gap: '0.6rem' }}>
        <div>
          <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>{user.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>Administrator</div>
        </div>
        <Link href="/products" style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.75)', textDecoration: 'none' }}>
          ↗ View Store
        </Link>
        <button
          type="button"
          onClick={() => {
            signingOutRef.current = true;
            logout();
            router.replace('/');
          }}
          style={{ textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '0.82rem', color: '#f3a683' }}
        >
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f3f2ea' }}>
      {/* Desktop Sidebar */}
      <aside className="lunesa-admin-sidebar" style={{ width: '248px', flexShrink: 0, position: 'sticky', top: 0, height: '100vh' }}>
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9990, display: 'flex' }}>
          <div onClick={() => setSidebarOpen(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div style={{ position: 'relative', width: '260px', height: '100%', zIndex: 1 }}>
            {renderSidebar()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header style={{ height: '60px', background: '#fff', borderBottom: '1px solid #d8d6c5', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 50 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              style={{ border: '1px solid #d8d6c5', background: '#f3f2ea', borderRadius: '0.45rem', padding: '0.35rem 0.65rem', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              Menu
            </button>
            <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.14em', color: '#505050', fontWeight: 500 }}>
              {tab}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={loadAll}
              style={{ padding: '0.45rem 0.9rem', borderRadius: '100rem', border: '1px solid #d8d6c5', background: '#fff', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              Refresh
            </button>
            <Link
              href="/products"
              style={{ padding: '0.45rem 0.95rem', borderRadius: '100rem', background: '#181615', color: '#fff', textDecoration: 'none', fontSize: '0.8rem' }}
            >
              View Store
            </Link>
          </div>
        </header>

        {toast && (
          <div
            role="status"
            style={{
              position: 'fixed',
              bottom: '1.5rem',
              right: '1.5rem',
              background: '#221b15',
              color: '#d6b885',
              padding: '0.8rem 1.35rem',
              borderRadius: '100rem',
              fontSize: '0.88rem',
              zIndex: 10000,
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            }}
          >
            {toast}
          </div>
        )}

        <main style={{ padding: '2rem clamp(1rem, 3vw, 2.5rem)', maxWidth: '82rem', width: '100%', margin: '0 auto' }}>
          {/* ---------- DASHBOARD ---------- */}
          {tab === 'dashboard' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
                <div>
                  <h1 className="heading-style-2" style={{ margin: 0 }}>Business Overview</h1>
                  <p style={{ color: '#505050', fontSize: '0.9rem', margin: '0.35rem 0 0' }}>Kalvarayan Hills Naturals — Tribal Women Producers</p>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {DATE_FILTERS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDateFilter(f)}
                      style={{
                        padding: '0.45rem 0.9rem',
                        borderRadius: '100rem',
                        border: '1px solid #181615',
                        background: dateFilter === f ? '#181615' : '#fff',
                        color: dateFilter === f ? '#fff' : '#181615',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                {[
                  { label: 'Total Revenue', value: formatMoney(stats.revenue_cents), accent: '#1b5e20' },
                  { label: 'Total Orders', value: String(stats.orders_count), accent: '#0d47a1' },
                  { label: 'Active Orders', value: String(stats.active_orders_count), accent: '#9c4f35' },
                  { label: 'Customers', value: String(stats.customers_count), accent: '#4a148c' },
                  { label: 'Pending Orders', value: String(stats.pending_count), accent: '#e65100' },
                ].map((k) => (
                  <div key={k.label} style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1.35rem 1.5rem' }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8e8e8e', marginBottom: '0.5rem' }}>{k.label}</div>
                    <div className="heading-style-3" style={{ margin: 0, color: k.accent }}>{k.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1.5rem' }}>
                  <h2 className="heading-style-5" style={{ margin: '0 0 1.25rem' }}>Sales by Category</h2>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {categoryBreakdown.map((c) => (
                      <div key={c.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.35rem' }}>
                          <span>{c.label}</span>
                          <span style={{ color: '#505050' }}>{c.pct}%</span>
                        </div>
                        <div style={{ height: '8px', background: '#ebeadc', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${c.pct}%`, height: '100%', background: c.color, transition: 'width 400ms ease' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1.5rem' }}>
                  <h2 className="heading-style-5" style={{ margin: '0 0 1rem' }}>Quick Actions</h2>
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    <button type="button" onClick={() => { setTab('products'); openAddProduct(); }} style={{ textAlign: 'left', padding: '0.75rem 1rem', borderRadius: '0.65rem', border: '1px solid #ebeadc', background: '#f3f2ea', cursor: 'pointer', fontSize: '0.9rem' }}>+ Add New Product</button>
                    <button type="button" onClick={() => { setTab('orders'); setOrderStatusFilter('pending'); }} style={{ textAlign: 'left', padding: '0.75rem 1rem', borderRadius: '0.65rem', border: '1px solid #ebeadc', background: '#f3f2ea', cursor: 'pointer', fontSize: '0.9rem' }}>→ View Pending Orders</button>
                    <button type="button" onClick={() => setTab('customers')} style={{ textAlign: 'left', padding: '0.75rem 1rem', borderRadius: '0.65rem', border: '1px solid #ebeadc', background: '#f3f2ea', cursor: 'pointer', fontSize: '0.9rem' }}>→ Customer Directory</button>
                    <button type="button" onClick={() => setTab('bookings')} style={{ textAlign: 'left', padding: '0.75rem 1rem', borderRadius: '0.65rem', border: '1px solid #ebeadc', background: '#f3f2ea', cursor: 'pointer', fontSize: '0.9rem' }}>→ Studio Bookings ({stats.bookings_count})</button>
                  </div>
                </div>
              </div>

              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1.5rem', overflowX: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className="heading-style-5" style={{ margin: 0 }}>Recent Orders</h2>
                  <button type="button" onClick={() => setTab('orders')} style={{ background: 'none', border: 'none', color: '#9c4f35', cursor: 'pointer', fontSize: '0.88rem', textDecoration: 'underline' }}>View All</button>
                </div>
                {orders.length === 0 ? (
                  <div style={{ padding: '2.5rem', textAlign: 'center', color: '#8e8e8e' }}>No orders yet. Orders placed at /checkout will appear here.</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #d8d6c5', textAlign: 'left', color: '#8e8e8e', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                        <th style={{ padding: '0.65rem' }}>Order ID</th>
                        <th style={{ padding: '0.65rem' }}>Customer</th>
                        <th style={{ padding: '0.65rem' }}>Items</th>
                        <th style={{ padding: '0.65rem' }}>Status</th>
                        <th style={{ padding: '0.65rem' }}>Total</th>
                        <th style={{ padding: '0.65rem' }}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 8).map((o) => (
                        <tr key={o.id} style={{ borderBottom: '1px solid #ebeadc' }}>
                          <td style={{ padding: '0.75rem 0.65rem', fontWeight: 600 }}>{o.order_number}</td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>{o.customer_name}</td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>{o.items?.length || 0}</td>
                          <td style={{ padding: '0.75rem 0.65rem' }}>
                            <span style={{ ...statusBadgeStyle(o.status), padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.72rem', textTransform: 'uppercase' }}>{o.status}</span>
                          </td>
                          <td style={{ padding: '0.75rem 0.65rem', fontWeight: 600 }}>{formatMoney(o.total_cents)}</td>
                          <td style={{ padding: '0.75rem 0.65rem', color: '#505050' }}>{new Date(o.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ---------- PRODUCTS ---------- */}
          {tab === 'products' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <h1 className="heading-style-2" style={{ margin: 0 }}>Products</h1>
                  <p style={{ color: '#505050', fontSize: '0.9rem', margin: '0.25rem 0 0' }}>{products.length} products in catalogue</p>
                </div>
                <button
                  type="button"
                  onClick={openAddProduct}
                  className="primary-button w-button"
                  style={{ padding: '0.75rem 1.5rem', borderRadius: '100rem', border: 'none', cursor: 'pointer' }}
                >
                  + Add Product
                </button>
              </div>

              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products by name, category, or description…"
                  style={{ width: '100%', maxWidth: '420px', padding: '0.65rem 1rem', borderRadius: '100rem', border: '1px solid #d4d4d4', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
                {filteredProducts.map((p) => (
                  <div key={p.id} style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ position: 'relative', aspectRatio: '4/3', background: '#f0efe5' }}>
                      <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      {p.badge && (
                        <span style={{ position: 'absolute', top: '0.6rem', left: '0.6rem', background: '#fff', color: '#181615', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0.2rem 0.55rem', borderRadius: '999px', fontWeight: 600 }}>
                          {p.badge}
                        </span>
                      )}
                      {p.featured && (
                        <span style={{ position: 'absolute', top: '0.6rem', right: '0.6rem', background: '#9c4f35', color: '#fff', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0.2rem 0.55rem', borderRadius: '999px', fontWeight: 600 }}>
                          Featured
                        </span>
                      )}
                    </div>
                    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '0.4rem' }}>
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8e8e8e' }}>
                        {p.category} · Stock: {p.stock ?? 0}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.98rem' }}>{p.name}</div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'baseline', marginBottom: '0.6rem' }}>
                        <strong style={{ color: '#9c4f35' }}>{formatMoney(p.price_cents)}</strong>
                        {p.original_price_cents && (
                          <span style={{ fontSize: '0.8rem', color: '#8e8e8e', textDecoration: 'line-through' }}>
                            {formatMoney(p.original_price_cents)}
                          </span>
                        )}
                      </div>
                      <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          style={{ padding: '0.5rem', borderRadius: '100rem', border: '1px solid #d8d6c5', background: '#f3f2ea', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          style={{ padding: '0.5rem', borderRadius: '100rem', border: '1px solid #ffcdd2', background: '#ffebee', color: '#b71c1c', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------- ORDERS ---------- */}
          {tab === 'orders' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <h1 className="heading-style-2" style={{ margin: 0 }}>Customer Orders</h1>
                  <p style={{ color: '#505050', fontSize: '0.9rem', margin: '0.25rem 0 0' }}>{orders.length} total orders</p>
                </div>
                <button
                  type="button"
                  onClick={loadAll}
                  style={{ padding: '0.6rem 1.2rem', borderRadius: '100rem', border: '1px solid #d8d6c5', background: '#fff', cursor: 'pointer', fontSize: '0.85rem' }}
                >
                  Refresh Orders
                </button>
              </div>

              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'grid', gap: '0.9rem' }}>
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order ID, customer name, email, or city…"
                  style={{ width: '100%', padding: '0.65rem 1rem', borderRadius: '100rem', border: '1px solid #d4d4d4', fontSize: '0.9rem' }}
                />
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {['all', ...ORDER_STATUSES].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setOrderStatusFilter(s)}
                      style={{
                        padding: '0.35rem 0.85rem',
                        borderRadius: '100rem',
                        border: '1px solid #d8d6c5',
                        background: orderStatusFilter === s ? '#181615' : '#f3f2ea',
                        color: orderStatusFilter === s ? '#fff' : '#181615',
                        cursor: 'pointer',
                        fontSize: '0.72rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                    >
                      {s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gap: '1rem' }}>
                {filteredOrders.length === 0 ? (
                  <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '3rem', textAlign: 'center', color: '#8e8e8e' }}>
                    No orders match your filter.
                  </div>
                ) : (
                  filteredOrders.map((order) => {
                    const expanded = expandedOrderId === order.id;
                    return (
                      <div key={order.id} style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', overflow: 'hidden' }}>
                        <div
                          onClick={() => setExpandedOrderId(expanded ? null : order.id)}
                          style={{ padding: '1.15rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', cursor: 'pointer' }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                              <strong>{order.order_number}</strong>
                              <span style={{ ...statusBadgeStyle(order.status), padding: '0.18rem 0.6rem', borderRadius: '999px', fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>
                                {order.status.replace('_', ' ')}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#505050', marginTop: '0.2rem' }}>
                              {order.customer_name} · {order.customer_email} · {new Date(order.created_at).toLocaleString()}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: 600 }}>{formatMoney(order.total_cents)}</div>
                              <div style={{ fontSize: '0.72rem', color: '#8e8e8e', textTransform: 'uppercase' }}>{order.payment_method || 'card'}</div>
                            </div>
                            <span style={{ color: '#9c4f35', fontSize: '0.82rem', fontWeight: 600 }}>{expanded ? 'Close ▲' : 'Manage ▼'}</span>
                          </div>
                        </div>

                        {expanded && (
                          <div style={{ padding: '1.25rem 1.5rem', background: '#f8f7f2', borderTop: '1px solid #ebeadc', display: 'grid', gap: '1.25rem' }}>
                            {order.items && order.items.length > 0 && (
                              <div>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8e8e8e', marginBottom: '0.6rem' }}>Ordered Products ({order.items.length})</div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                                  {order.items.map((item, idx) => (
                                    <div key={idx} style={{ display: 'flex', gap: '0.75rem', background: '#fff', padding: '0.75rem', borderRadius: '0.75rem', border: '1px solid #ebeadc', alignItems: 'center' }}>
                                      {item.image_url && <img src={item.image_url} alt={item.name || ''} style={{ width: '48px', height: '56px', objectFit: 'cover', borderRadius: '0.4rem' }} />}
                                      <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 500, fontSize: '0.88rem' }}>{item.name}</div>
                                        <div style={{ fontSize: '0.78rem', color: '#8e8e8e' }}>Qty {item.quantity || 1} × {formatMoney(item.price_cents)}</div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                              <div style={{ background: '#fff', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #ebeadc' }}>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8e8e8e', marginBottom: '0.35rem' }}>Customer</div>
                                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{order.customer_name}</div>
                                <a href={`mailto:${order.customer_email}`} style={{ fontSize: '0.82rem', color: '#9c4f35' }}>{order.customer_email}</a>
                              </div>
                              <div style={{ background: '#fff', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #ebeadc' }}>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8e8e8e', marginBottom: '0.35rem' }}>Shipping Destination</div>
                                <div style={{ fontSize: '0.85rem', color: '#505050' }}>
                                  {order.shipping_address || '—'}<br />
                                  {order.city} {order.postal_code}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #d8d6c5' }}>
                              <div>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8e8e8e', marginBottom: '0.5rem' }}>Update Status</div>
                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                  {ORDER_STATUSES.map((s) => (
                                    <button
                                      key={s}
                                      type="button"
                                      disabled={order.status === s}
                                      onClick={() => handleOrderStatus(order.id, s)}
                                      style={{
                                        padding: '0.4rem 0.8rem',
                                        borderRadius: '100rem',
                                        border: '1px solid #d8d6c5',
                                        background: order.status === s ? '#181615' : '#fff',
                                        color: order.status === s ? '#fff' : '#181615',
                                        cursor: order.status === s ? 'default' : 'pointer',
                                        fontSize: '0.72rem',
                                        textTransform: 'uppercase',
                                      }}
                                    >
                                      {s.replace('_', ' ')}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order)}
                                style={{ padding: '0.5rem 1rem', borderRadius: '100rem', border: '1px solid #ffcdd2', background: '#ffebee', color: '#b71c1c', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}
                              >
                                Delete Order
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ---------- CUSTOMERS ---------- */}
          {tab === 'customers' && (
            <div>
              <h1 className="heading-style-2" style={{ margin: '0 0 0.25rem' }}>Customers</h1>
              <p style={{ color: '#505050', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{customers.length} registered accounts</p>

              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
                <input
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customers by name or email…"
                  style={{ width: '100%', maxWidth: '420px', padding: '0.65rem 1rem', borderRadius: '100rem', border: '1px solid #d4d4d4', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f8f7f2', borderBottom: '1px solid #d8d6c5', textAlign: 'left', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8e8e8e' }}>
                      <th style={{ padding: '0.85rem 1.25rem' }}>Customer</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Email</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Role</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Orders</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Total Spend</th>
                      <th style={{ padding: '0.85rem 1.25rem' }}>Member Since</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} style={{ borderBottom: '1px solid #ebeadc' }}>
                        <td style={{ padding: '0.9rem 1.25rem', fontWeight: 500 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                            <span style={{ width: '32px', height: '32px', borderRadius: '999px', background: '#ebeadc', display: 'grid', placeItems: 'center', fontSize: '0.8rem', fontWeight: 600 }}>
                              {(c.name || c.email || '?')[0].toUpperCase()}
                            </span>
                            {c.name}
                          </div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem', color: '#505050' }}>{c.email}</td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span style={{ padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.7rem', textTransform: 'uppercase', background: c.role === 'admin' ? '#221b15' : '#f3f2ea', color: c.role === 'admin' ? '#d6b885' : '#181615' }}>
                            {c.role}
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>{c.orders_count}</td>
                        <td style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>{formatMoney(c.total_spend_cents)}</td>
                        <td style={{ padding: '0.9rem 1.25rem', color: '#505050', fontSize: '0.82rem' }}>{new Date(c.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------- BOOKINGS ---------- */}
          {tab === 'bookings' && (
            <div>
              <h1 className="heading-style-2" style={{ margin: '0 0 0.25rem' }}>Studio Bookings</h1>
              <p style={{ color: '#505050', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{bookings.length} appointment requests</p>
              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', overflow: 'hidden' }}>
                {bookings.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#8e8e8e' }}>No booking requests yet.</div>
                ) : (
                  bookings.map((b) => (
                    <div key={b.id} style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #ebeadc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <strong>{b.name}</strong> ({b.email}) — <span style={{ color: '#9c4f35' }}>{b.service}</span>
                        <div style={{ fontSize: '0.8rem', color: '#8e8e8e' }}>
                          {b.preferred_date ? `Preferred: ${b.preferred_date}` : 'No date specified'}
                          {b.notes ? ` · ${b.notes}` : ''}
                        </div>
                      </div>
                      <select
                        value={b.status}
                        onChange={(e) => handleBookingStatus(b.id, e.target.value)}
                        style={{ padding: '0.4rem 0.9rem', borderRadius: '100rem', border: '1px solid #d4d4d4', fontSize: '0.82rem' }}
                      >
                        <option value="pending">pending</option>
                        <option value="confirmed">confirmed</option>
                        <option value="completed">completed</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ---------- SUBSCRIBERS ---------- */}
          {tab === 'subscribers' && (
            <div>
              <h1 className="heading-style-2" style={{ margin: '0 0 0.25rem' }}>Newsletter Subscribers</h1>
              <p style={{ color: '#505050', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{subscribers.length} active subscribers</p>
              <div style={{ background: '#fff', border: '1px solid #d8d6c5', borderRadius: '1rem', overflow: 'hidden' }}>
                {subscribers.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#8e8e8e' }}>No newsletter subscribers yet.</div>
                ) : (
                  subscribers.map((s) => (
                    <div key={s.id} style={{ padding: '0.9rem 1.5rem', borderBottom: '1px solid #ebeadc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 500 }}>{s.email}</span>
                      <span style={{ fontSize: '0.8rem', color: '#8e8e8e' }}>{new Date(s.created_at).toLocaleDateString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ---------- ADD / EDIT PRODUCT MODAL ---------- */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9995, background: 'rgba(15,13,11,0.55)', display: 'grid', placeItems: 'center', padding: '1rem', overflowY: 'auto' }}>
          <form
            onSubmit={handleSaveProduct}
            style={{ background: '#fff', width: '100%', maxWidth: '580px', borderRadius: '1.25rem', padding: '2rem', maxHeight: '90vh', overflowY: 'auto', display: 'grid', gap: '1rem' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="heading-style-4" style={{ margin: 0 }}>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Product Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', background: '#fff' }}>
                  <option value="Oils">Oils</option>
                  <option value="Honey Jars">Honey Jars</option>
                  <option value="Sweet & Dry Fruit">Sweet &amp; Dry Fruit</option>
                  <option value="Podi Varieties">Podi Varieties</option>
                  <option value="Traditional Rice">Traditional Rice</option>
                  <option value="Aval & Combos">Aval &amp; Combos</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Badge (optional)</label>
                <input placeholder="Bestseller, New…" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Price ($) *</label>
                <input required type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Original ($)</label>
                <input type="number" min="0" step="0.01" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>Stock</label>
                <input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.35rem' }}>Product Image (Upload file or paste URL)</label>
              <label style={{ display: 'block', padding: '0.9rem', border: '2px dashed #d8d6c5', borderRadius: '0.75rem', textAlign: 'center', cursor: 'pointer', background: '#f8f7f2', fontSize: '0.82rem', marginBottom: '0.6rem' }}>
                Click to upload PNG / JPG / WEBP (auto-compressed)
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
              </label>
              <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="/images/img-03.jpeg or https://..." style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', fontSize: '0.85rem' }} />
              {form.image_url && (
                <img src={form.image_url} alt="Preview" style={{ marginTop: '0.65rem', width: '96px', height: '96px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid #d8d6c5' }} />
              )}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
              Mark as Featured product
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
              <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '0.7rem 1.35rem', borderRadius: '100rem', border: '1px solid #d8d6c5', background: '#fff', cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" disabled={savingProduct} className="primary-button w-button" style={{ padding: '0.7rem 1.65rem', borderRadius: '100rem', border: 'none', cursor: 'pointer' }}>
                {savingProduct ? 'Saving…' : editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------- DELETE CONFIRMATION MODAL ---------- */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9996, background: 'rgba(15,13,11,0.55)', display: 'grid', placeItems: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', width: '100%', maxWidth: '400px', borderRadius: '1.25rem', padding: '2rem', textAlign: 'center' }}>
            <h2 className="heading-style-5" style={{ margin: '0 0 0.5rem' }}>Delete Product?</h2>
            <p style={{ color: '#505050', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Are you sure you want to permanently remove <strong>{deleteTarget.name}</strong>?
            </p>
            <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center' }}>
              <button type="button" onClick={() => setDeleteTarget(null)} style={{ padding: '0.65rem 1.35rem', borderRadius: '100rem', border: '1px solid #d8d6c5', background: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={handleConfirmDelete} style={{ padding: '0.65rem 1.35rem', borderRadius: '100rem', border: 'none', background: '#b71c1c', color: '#fff', cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
