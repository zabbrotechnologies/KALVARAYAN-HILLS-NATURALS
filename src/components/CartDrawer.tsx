'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';

const FREE_SHIPPING_THRESHOLD_CENTS = 10000;

export default function CartDrawer() {
  const { items, subtotalCents, totalItems, isOpen, closeCart, updateQuantity, removeItem } = useCart();

  if (!isOpen) return null;

  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents);
  const progressPct = Math.min(100, (subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100);

  return (
    <>
      <div
        onClick={closeCart}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 13, 11, 0.45)',
          zIndex: 9998,
        }}
      />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(440px, 100vw)',
          background: '#f3f2ea',
          color: '#181615',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(15, 13, 11, 0.16)',
        }}
      >
        <div
          style={{
            padding: '1.5rem 1.75rem',
            borderBottom: '1px solid #d8d6c5',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h2 className="heading-style-5" style={{ margin: 0 }}>
            Your Bag ({totalItems})
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            style={{
              background: '#fff',
              border: '1px solid #d8d6c5',
              borderRadius: '100rem',
              width: '2.25rem',
              height: '2.25rem',
              cursor: 'pointer',
              fontSize: '1.1rem',
              color: '#181615',
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: '0.9rem 1.75rem', borderBottom: '1px solid #ebeadc', background: '#f0efe5' }}>
          <div style={{ fontSize: '0.85rem', color: '#505050', marginBottom: '0.45rem' }}>
            {remainingForFree === 0
              ? 'You unlocked complimentary studio shipping!'
              : `Add $${(remainingForFree / 100).toFixed(2)} more for free shipping`}
          </div>
          <div style={{ height: '5px', background: '#d8d6c5', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: '#9c4f35',
                transition: 'width 250ms ease',
              }}
            />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.75rem', display: 'grid', gap: '1rem', alignContent: 'start' }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#505050' }}>
              <p style={{ marginBottom: '1.25rem' }}>Your shopping bag is currently empty.</p>
              <Link
                href="/products"
                onClick={closeCart}
                className="primary-button w-inline-block"
                style={{ textDecoration: 'none', padding: '0.75rem 1.5rem', display: 'inline-block' }}
              >
                Explore Products
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.slug}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  background: '#fff',
                  padding: '0.85rem',
                  borderRadius: '0.85rem',
                  border: '1px solid #e9ecef',
                }}
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  style={{ width: '72px', height: '88px', objectFit: 'cover', borderRadius: '0.5rem' }}
                />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '0.95rem', fontWeight: 500 }}>{item.name}</strong>
                    <span style={{ color: '#9c4f35', fontWeight: 500 }}>
                      ${((item.price_cents * item.quantity) / 100).toFixed(2)}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#8e8e8e' }}>{item.category}</span>
                  <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid #d8d6c5', borderRadius: '100rem', padding: '0.15rem 0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '0 0.35rem', fontSize: '1rem' }}
                      >
                        −
                      </button>
                      <span style={{ fontSize: '0.85rem', minWidth: '1.25rem', textAlign: 'center' }}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '0 0.35rem', fontSize: '1rem' }}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.slug)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.8rem', color: '#8e8e8e', textDecoration: 'underline' }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div style={{ padding: '1.5rem 1.75rem', borderTop: '1px solid #d8d6c5', background: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.95rem' }}>
              <span>Subtotal</span>
              <strong>${(subtotalCents / 100).toFixed(2)}</strong>
            </div>
            <p style={{ fontSize: '0.8rem', color: '#8e8e8e', margin: '0 0 1rem' }}>
              Use code <strong>LUNESA20</strong> at checkout for 20% off.
            </p>
            <Link
              href="/checkout"
              onClick={closeCart}
              className="primary-button w-inline-block"
              style={{
                display: 'block',
                textAlign: 'center',
                width: '100%',
                padding: '0.9rem 1.5rem',
                borderRadius: '100rem',
                textDecoration: 'none',
              }}
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
