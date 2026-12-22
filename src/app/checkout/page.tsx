'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export default function CheckoutPage() {
  const { items, subtotalCents, clearCart } = useCart();
  const { user, token } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod'>('card');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order_number: string;
    total_cents: number;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
    }
  }, [user]);

  const discountCents = appliedPromo === 'LUNESA20' ? Math.round(subtotalCents * 0.2) : 0;
  const shippingCents = subtotalCents - discountCents >= 10000 || items.length === 0 ? 0 : 1200;
  const totalCents = subtotalCents - discountCents + shippingCents;

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === 'LUNESA20') {
      setAppliedPromo('LUNESA20');
      setPromoMsg('Code LUNESA20 applied — 20% off!');
    } else {
      setAppliedPromo('');
      setPromoMsg('Invalid code. Try LUNESA20.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          customerName,
          customerEmail,
          shippingAddress,
          city,
          postalCode,
          paymentMethod,
          promoCode: appliedPromo,
          items,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not place order.');

      setConfirmedOrder({
        order_number: data.data.order_number,
        total_cents: data.data.total_cents,
      });
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="page-wrapper"
      style={{
        minHeight: '100vh',
        background: 'var(--_color---background-color--bg-color-beige-1, #f3f2ea)',
      }}
    >
      <header
        style={{
          padding: '1.5rem 5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6ab01f008accdba58194a761_lunera-logo-mark-dark.svg"
            width={29}
            height={33}
            alt="Lunesa logo"
          />
          <div className="navbar-brand-text" style={{ color: '#181615' }}>Lunesa</div>
        </Link>
        <Link href="/products" className="secondary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.7rem 1.4rem' }}>
          Continue Shopping
        </Link>
      </header>

      <main className="container-main" style={{ maxWidth: '68rem', margin: '2rem auto 5rem', padding: '0 1.5rem' }}>
        {confirmedOrder ? (
          <div
            style={{
              background: '#fff',
              borderRadius: '1.5rem',
              border: '1px solid #d8d6c5',
              padding: '3.5rem 2rem',
              textAlign: 'center',
              maxWidth: '38rem',
              margin: '3rem auto',
            }}
          >
            <div className="section-eyebrow" style={{ justifyContent: 'center', marginBottom: '1rem' }}>
              <div className="section-eyebrow-dot" />
              <div className="caption-label">Order Confirmed</div>
            </div>
            <h1 className="heading-style-2" style={{ marginBottom: '0.75rem' }}>
              Thank you for your <em className="heading-accent">order</em>
            </h1>
            <p className="text-color-body" style={{ marginBottom: '1.5rem' }}>
              Order <strong>{confirmedOrder.order_number}</strong> totaling{' '}
              <strong>${(confirmedOrder.total_cents / 100).toFixed(2)}</strong> has been received.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              {user && (
                <Link href="/account" className="primary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.85rem 1.75rem' }}>
                  View Orders
                </Link>
              )}
              <Link href="/products" className="secondary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.85rem 1.75rem' }}>
                Shop More
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '5rem 1rem' }}>
            <h1 className="heading-style-3" style={{ marginBottom: '1rem' }}>Your bag is empty</h1>
            <Link href="/products" className="primary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.85rem 1.75rem' }}>
              Browse Products
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', alignItems: 'start' }}>
            <form
              onSubmit={handleSubmit}
              style={{
                background: '#fff',
                borderRadius: '1.25rem',
                border: '1px solid #d8d6c5',
                padding: '2rem',
                display: 'grid',
                gap: '1.1rem',
              }}
            >
              <h1 className="heading-style-4" style={{ margin: '0 0 0.25rem' }}>Checkout</h1>

              <div>
                <label htmlFor="co-name" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem' }}>Full name</label>
                <input id="co-name" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>

              <div>
                <label htmlFor="co-email" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem' }}>Email address</label>
                <input id="co-email" type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>

              <div>
                <label htmlFor="co-addr" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem' }}>Shipping address</label>
                <input id="co-addr" required value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label htmlFor="co-city" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem' }}>City</label>
                  <input id="co-city" required value={city} onChange={(e) => setCity(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
                </div>
                <div>
                  <label htmlFor="co-zip" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem' }}>Postal code</label>
                  <input id="co-zip" required value={postalCode} onChange={(e) => setPostalCode(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4' }} />
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>Payment method</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    style={{
                      padding: '0.7rem',
                      borderRadius: '0.6rem',
                      border: `1.5px solid ${paymentMethod === 'card' ? '#9c4f35' : '#d4d4d4'}`,
                      background: paymentMethod === 'card' ? '#fff8f5' : '#fff',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                    }}
                  >
                    Credit / Debit Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    style={{
                      padding: '0.7rem',
                      borderRadius: '0.6rem',
                      border: `1.5px solid ${paymentMethod === 'cod' ? '#9c4f35' : '#d4d4d4'}`,
                      background: paymentMethod === 'cod' ? '#fff8f5' : '#fff',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                    }}
                  >
                    Cash on Delivery
                  </button>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#8e8e8e', marginTop: '0.4rem' }}>
                  Demo checkout — no real payment is charged.
                </div>
              </div>

              {error && (
                <div style={{ padding: '0.65rem 0.9rem', borderRadius: '0.5rem', background: '#fff5f2', border: '1px solid #9c4f35', color: '#9c4f35', fontSize: '0.85rem' }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="primary-button w-button"
                style={{ width: '100%', padding: '0.95rem', borderRadius: '100rem', border: 'none', cursor: 'pointer', fontSize: '1rem' }}
              >
                {submitting ? 'Placing order…' : `Place Order — $${(totalCents / 100).toFixed(2)}`}
              </button>
            </form>

            {/* Order Summary */}
            <aside style={{ background: '#fff', borderRadius: '1.25rem', border: '1px solid #d8d6c5', padding: '2rem' }}>
              <h2 className="heading-style-5" style={{ margin: '0 0 1.25rem' }}>Order Summary</h2>
              <div style={{ display: 'grid', gap: '0.85rem', marginBottom: '1.25rem' }}>
                {items.map((item) => (
                  <div key={item.slug} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <img src={item.image_url} alt={item.name} style={{ width: '52px', height: '64px', objectFit: 'cover', borderRadius: '0.45rem' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{item.name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#8e8e8e' }}>Qty {item.quantity}</div>
                    </div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                      ${((item.price_cents * item.quantity) / 100).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  placeholder="Promo code (LUNESA20)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  style={{ flex: 1, padding: '0.6rem 0.9rem', borderRadius: '100rem', border: '1px solid #d4d4d4', fontSize: '0.85rem' }}
                />
                <button
                  type="button"
                  onClick={applyPromo}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '100rem', border: '1px solid #181615', background: '#181615', color: '#fff', cursor: 'pointer', fontSize: '0.85rem' }}
                >
                  Apply
                </button>
              </div>
              {promoMsg && <div style={{ fontSize: '0.8rem', color: appliedPromo ? '#9c4f35' : '#8e8e8e', marginBottom: '1rem' }}>{promoMsg}</div>}

              <div style={{ borderTop: '1px solid #ebeadc', paddingTop: '1rem', display: 'grid', gap: '0.5rem', fontSize: '0.92rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#505050' }}>Subtotal</span>
                  <span>${(subtotalCents / 100).toFixed(2)}</span>
                </div>
                {discountCents > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9c4f35' }}>
                    <span>Discount ({appliedPromo})</span>
                    <span>−${(discountCents / 100).toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#505050' }}>Shipping</span>
                  <span>{shippingCents === 0 ? 'Free' : `$${(shippingCents / 100).toFixed(2)}`}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #ebeadc', paddingTop: '0.75rem', marginTop: '0.25rem', fontSize: '1.05rem', fontWeight: 600 }}>
                  <span>Total</span>
                  <span>${(totalCents / 100).toFixed(2)}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
