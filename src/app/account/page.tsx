'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

interface OrderRecord {
  id: number;
  order_number: string;
  total_cents: number;
  status: string;
  created_at: string;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, token, loading, logout } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (signingOutRef.current) return;
    if (!loading && !user) {
      router.replace('/signin');
      return;
    }
    if (user && token) {
      fetch('/api/orders/mine', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.data) setOrders(data.data);
        })
        .catch(() => {});
    }
  }, [user, token, loading, router]);

  if (loading || !user) {
    return <div style={{ minHeight: '100vh', background: '#f3f2ea' }} />;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f3f2ea' }}>
      <header style={{ padding: '1.5rem 5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6ab01f008accdba58194a761_lunera-logo-mark-dark.svg"
            width={29}
            height={33}
            alt="Lunesa logo"
          />
          <div className="navbar-brand-text" style={{ color: '#181615' }}>Lunesa</div>
        </Link>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link href="/products" className="secondary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.7rem 1.35rem' }}>
            Shop Products
          </Link>
          <button
            type="button"
            onClick={() => {
              signingOutRef.current = true;
              logout();
              router.replace('/');
            }}
            className="primary-button w-button"
            style={{ padding: '0.7rem 1.35rem', borderRadius: '100rem', border: 'none', cursor: 'pointer' }}
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="container-main" style={{ maxWidth: '58rem', margin: '2rem auto 5rem', padding: '0 1.5rem' }}>
        <div className="section-eyebrow" style={{ marginBottom: '0.75rem' }}>
          <div className="section-eyebrow-dot" />
          <div className="caption-label">Member Account</div>
        </div>
        <h1 className="heading-style-2" style={{ marginBottom: '0.5rem' }}>
          Welcome, <em className="heading-accent">{user.name}</em>
        </h1>
        <p className="text-color-body" style={{ marginBottom: '2.5rem' }}>{user.email}</p>

        <section style={{ background: '#fff', borderRadius: '1.25rem', border: '1px solid #d8d6c5', padding: '2rem' }}>
          <h2 className="heading-style-4" style={{ margin: '0 0 1.25rem' }}>Order History</h2>
          {orders.length === 0 ? (
            <div style={{ color: '#505050', padding: '1.5rem 0' }}>
              You haven&apos;t placed any orders yet.{' '}
              <Link href="/products" style={{ color: '#9c4f35', fontWeight: 500 }}>
                Explore Lunesa Rituals →
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    padding: '1rem 1.25rem',
                    borderRadius: '0.75rem',
                    background: '#f3f2ea',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{order.order_number}</div>
                    <div style={{ fontSize: '0.82rem', color: '#505050' }}>
                      {new Date(order.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span className="category-chip" style={{ textTransform: 'capitalize' }}>
                      {order.status}
                    </span>
                    <strong>${(order.total_cents / 100).toFixed(2)}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
