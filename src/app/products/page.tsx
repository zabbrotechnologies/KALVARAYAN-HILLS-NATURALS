'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { INITIAL_PRODUCTS, ProductItem } from '@/data/products';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const CATEGORIES = [
  'All',
  'Oils',
  'Honey Jars',
  'Sweet & Dry Fruit',
  'Podi Varieties',
  'Traditional Rice',
  'Aval & Combos',
] as const;

export default function ProductsPage() {
  const { addItem, openCart, totalItems } = useCart();
  const { user } = useAuth();

  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/products')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!cancelled && payload?.data && Array.isArray(payload.data) && payload.data.length > 0) {
          setProducts(
            payload.data.map((row: Partial<ProductItem>) => {
              const fallback = INITIAL_PRODUCTS.find((p) => p.slug === row.slug);
              return {
                id: row.id,
                slug: row.slug || fallback?.slug || '',
                name: row.name || fallback?.name || 'Product',
                category: (row.category as ProductItem['category']) || fallback?.category || 'Hair Care',
                price_cents: typeof row.price_cents === 'number' ? row.price_cents : fallback?.price_cents || 0,
                image_url: row.image_url || fallback?.image_url || '/images/img-03.jpeg',
                description: row.description || fallback?.description || '',
              };
            })
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      const catOk = activeCategory === 'All' || p.category === activeCategory;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price_cents - b.price_cents);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price_cents - a.price_cents);
    }
    return list;
  }, [products, activeCategory, search, sortBy]);

  return (
    <div
      className="page-wrapper"
      style={{
        minHeight: '100vh',
        background: 'var(--_color---background-color--bg-color-beige-1, #f3f2ea)',
      }}
    >
      <div className="announcement-bar">
        <div className="announcement-bar-text">
          Complimentary shipping over $100 — use code <strong>LUNESA20</strong> for 20% off your order.{' '}
          <Link href="/checkout" className="announcement-bar-link">
            Checkout
          </Link>
        </div>
      </div>

      <header
        className="navbar"
        style={{
          position: 'relative',
          padding: '1.5rem 5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <Link
          href="/"
          aria-label="Lunesa home"
          className="navbar-brand w-inline-block"
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}
        >
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6ab01f008accdba58194a761_lunera-logo-mark-dark.svg"
            width={29}
            height={33}
            alt="Lunesa logo"
          />
          <div className="navbar-brand-text" style={{ color: '#181615' }}>
            Kalvarayan Hills Naturals
          </div>
        </Link>

        <div className="navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link
            href="/"
            className="secondary-button w-inline-block"
            style={{ textDecoration: 'none', padding: '0.7rem 1.35rem' }}
          >
            Home
          </Link>
          <Link
            href={user ? '/account' : '/signin'}
            className="secondary-button w-inline-block"
            style={{ textDecoration: 'none', padding: '0.7rem 1.35rem' }}
          >
            {user ? 'Account' : 'Sign In'}
          </Link>
          <button
            type="button"
            onClick={openCart}
            className="primary-button w-button"
            style={{
              padding: '0.7rem 1.45rem',
              borderRadius: '100rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.95rem',
            }}
          >
            Bag ({totalItems})
          </button>
        </div>
      </header>

      <main className="section_products section-gap is-large" style={{ paddingTop: '3rem', paddingBottom: '6rem' }}>
        <div className="container-main section-wrapper">
          <div className="section-header-row" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div className="section-header">
              <div className="section-eyebrow">
                <div className="section-eyebrow-dot" />
                <div className="caption-label">Kalvarayan Hills Naturals</div>
              </div>
              <h1 className="heading-style-2">
                Our <em className="heading-accent">products</em>, from the hills
              </h1>
              <p className="section-summary">
                Daily cooking, traditional taste, small batch packing. Natural food products by tribal women producers.
              </p>
            </div>
          </div>

          {/* Search, Category Filter & Sort Toolbar */}
          <div
            style={{
              marginTop: '2rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className="tag-pill"
                    style={{
                      cursor: 'pointer',
                      border: isActive ? '1px solid #181615' : '1px solid #d8d6c5',
                      background: isActive ? '#181615' : '#ffffff',
                      color: isActive ? '#ffffff' : '#181615',
                      padding: '0.55rem 1.2rem',
                      transition: 'all 180ms ease',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products…"
                aria-label="Search products"
                style={{
                  padding: '0.6rem 1.1rem',
                  borderRadius: '100rem',
                  border: '1px solid #d8d6c5',
                  background: '#ffffff',
                  fontSize: '0.9rem',
                  minWidth: '220px',
                }}
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
                aria-label="Sort products"
                style={{
                  padding: '0.6rem 1.1rem',
                  borderRadius: '100rem',
                  border: '1px solid #d8d6c5',
                  background: '#ffffff',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#505050' }}>
              No products matched your search.
            </div>
          ) : (
            <div role="list" className="blog-list w-dyn-items khn-products-grid" style={{ marginTop: '2.5rem' }}>
              {filtered.map((product) => (
                <div key={product.slug} role="listitem" className="w-dyn-item">
                  <div className="blog-card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <Link href={`/products/${product.slug}`} prefetch={true} className="blog-card-image-wrapper" style={{ display: 'block' }}>
                      <img
                        src={product.image_url}
                        loading="lazy"
                        width={826}
                        height={1298}
                        alt={product.name}
                        className="blog-card-image"
                      />
                    </Link>
                    <div
                      className="blog-card-body"
                      style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: '0.75rem' }}
                    >
                      <div className="blog-card-meta">
                        <div className="category-chip">{product.category}</div>
                        <div className="text-color-brand text-weight-medium">
                          {product.price_cents > 0
                            ? `Rs. ${(product.price_cents / 100).toFixed(0)}`
                            : 'Price on request'}
                        </div>
                      </div>
                      <Link href={`/products/${product.slug}`} prefetch={true} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <h2 className="heading-style-5 is-link-title">{product.name}</h2>
                      </Link>
                      <p className="service-card-text" style={{ flex: 1 }}>
                        {product.description}
                      </p>
                      <div className="khn-product-card-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <Link
                          href={`/products/${product.slug}`}
                          prefetch={true}
                          className="secondary-button w-inline-block"
                          style={{
                            textAlign: 'center',
                            padding: '0.75rem 0.9rem',
                            borderRadius: '100rem',
                            textDecoration: 'none',
                            fontSize: '0.88rem',
                            border: '1px solid #d8d6c5',
                          }}
                        >
                          View Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => addItem(product)}
                          className="primary-button w-button"
                          style={{
                            padding: '0.75rem 0.9rem',
                            borderRadius: '100rem',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '0.88rem',
                          }}
                        >
                          Add to bag
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
