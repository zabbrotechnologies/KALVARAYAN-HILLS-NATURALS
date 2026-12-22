'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { INITIAL_PRODUCTS, ProductItem } from '@/data/products';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const PACK_OPTIONS = [
  { id: 'standard', label: 'Standard Pack', multiplier: 1 },
  { id: 'family', label: 'Family Pack (2×)', multiplier: 1.9 },
  { id: 'gift', label: 'Gift Jar / Hamper', multiplier: 2.2 },
];

// Lightweight client-side catalog cache for instant product-to-product transitions
let cachedCatalog: ProductItem[] | null = null;
let catalogFetchPromise: Promise<ProductItem[]> | null = null;

function getRelatedProducts(catalog: ProductItem[], current: ProductItem | null, slug: string): ProductItem[] {
  const others = catalog.filter((p) => p.slug !== slug);
  const sameCat = current ? others.filter((p) => p.category === current.category) : [];
  const rest = current ? others.filter((p) => p.category !== current.category) : others;
  return [...sameCat, ...rest].slice(0, 4);
}

async function loadCatalogCached(): Promise<ProductItem[]> {
  if (cachedCatalog) return cachedCatalog;
  if (!catalogFetchPromise) {
    catalogFetchPromise = fetch('/api/products')
      .then((r) => (r.ok ? r.json() : null))
      .then((all) => {
        if (Array.isArray(all?.data) && all.data.length > 0) {
          cachedCatalog = all.data;
          return all.data as ProductItem[];
        }
        return INITIAL_PRODUCTS;
      })
      .catch(() => INITIAL_PRODUCTS)
      .finally(() => {
        catalogFetchPromise = null;
      });
  }
  return catalogFetchPromise;
}

export default function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const { addItem, openCart, totalItems } = useCart();
  const { user } = useAuth();

  const initialList = cachedCatalog || INITIAL_PRODUCTS;
  const initialProduct = initialList.find((p) => p.slug === slug) || null;

  const [product, setProduct] = useState<ProductItem | null>(initialProduct);
  const [related, setRelated] = useState<ProductItem[]>(() =>
    getRelatedProducts(initialList, initialProduct, slug)
  );
  const [loading, setLoading] = useState(!initialProduct);
  const [packId, setPackId] = useState('standard');
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'ingredients' | 'shipping'>('description');

  useEffect(() => {
    let cancelled = false;
    const baseList = cachedCatalog || INITIAL_PRODUCTS;
    const immediate = baseList.find((p) => p.slug === slug) || null;

    // Render instantly from cached or bundled catalog (no blank wait)
    setProduct(immediate);
    setRelated(getRelatedProducts(baseList, immediate, slug));
    setLoading(!immediate);
    setQty(1);
    setPackId('standard');

    // Silently sync latest catalog once in the background (or fetch single item if unknown slug)
    loadCatalogCached()
      .then(async (catalog) => {
        if (cancelled) return;
        let found = catalog.find((p) => p.slug === slug) || null;
        if (!found) {
          const single = await fetch(`/api/products/${encodeURIComponent(slug)}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);
          found = single?.data || null;
        }
        if (cancelled) return;
        setProduct(found);
        setRelated(getRelatedProducts(catalog, found, slug));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const selectedPack = PACK_OPTIONS.find((p) => p.id === packId) || PACK_OPTIONS[0];
  const basePrice = product?.price_cents || 0;
  const computedPriceCents =
    basePrice > 0 ? Math.round(basePrice * selectedPack.multiplier) : 0;

  const handleAddToBag = (redirectCheckout = false) => {
    if (!product) return;
    const itemToAdd: ProductItem = {
      ...product,
      slug: `${product.slug}__${selectedPack.id}`,
      name:
        selectedPack.id === 'standard'
          ? product.name
          : `${product.name} (${selectedPack.label})`,
      price_cents: computedPriceCents > 0 ? computedPriceCents : 10000,
    };
    for (let i = 0; i < qty; i++) {
      addItem(itemToAdd);
    }
    if (redirectCheckout) {
      router.push('/checkout');
    } else {
      openCart();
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
      <div className="announcement-bar">
        <div className="announcement-bar-text">
          From the Hills, To Your Home — Natural food products by tribal women producers.{' '}
          <Link href="/products" className="announcement-bar-link">
            Shop All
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
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}
        >
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6ab01f008accdba58194a761_lunera-logo-mark-dark.svg"
            width={29}
            height={33}
            alt="Kalvarayan Hills Naturals logo"
          />
          <div className="navbar-brand-text" style={{ color: '#181615' }}>
            Kalvarayan
          </div>
        </Link>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link
            href="/products"
            className="secondary-button w-inline-block"
            style={{ textDecoration: 'none', padding: '0.7rem 1.35rem' }}
          >
            Products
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

      <main className="container-main" style={{ maxWidth: '76rem', margin: '1rem auto 6rem', padding: '0 1.5rem' }}>
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          style={{
            display: 'flex',
            gap: '0.5rem',
            fontSize: '0.82rem',
            color: '#8e8e8e',
            marginBottom: '2rem',
            flexWrap: 'wrap',
          }}
        >
          <Link href="/" style={{ color: '#505050', textDecoration: 'none' }}>Home</Link>
          <span>/</span>
          <Link href="/products" style={{ color: '#505050', textDecoration: 'none' }}>Products</Link>
          <span>/</span>
          <span style={{ color: '#181615', fontWeight: 500 }}>{product?.name || 'Loading…'}</span>
        </nav>

        {!loading && !product ? (
          <div style={{ textAlign: 'center', padding: '5rem 1rem', background: '#fff', borderRadius: '1.5rem', border: '1px solid #d8d6c5' }}>
            <h1 className="heading-style-3" style={{ marginBottom: '0.75rem' }}>Product Not Found</h1>
            <p style={{ color: '#505050', marginBottom: '1.5rem' }}>
              We could not find the product you were looking for.
            </p>
            <Link href="/products" className="primary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.85rem 1.75rem' }}>
              Back to Products
            </Link>
          </div>
        ) : product ? (
          <>
            {/* Main Product Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 'clamp(2rem, 5vw, 4rem)',
                alignItems: 'start',
                marginBottom: '4rem',
              }}
            >
              {/* Image Panel */}
              <div
                style={{
                  background: '#fff',
                  borderRadius: '1.5rem',
                  border: '1px solid #d8d6c5',
                  overflow: 'hidden',
                  aspectRatio: '4 / 4.4',
                }}
              >
                <img
                  src={product.image_url}
                  alt={product.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              {/* Details & Purchase Panel */}
              <div style={{ display: 'grid', gap: '1.25rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="category-chip">{product.category}</span>
                  <span style={{ fontSize: '0.8rem', color: '#1b5e20', background: '#e8f5e9', padding: '0.2rem 0.65rem', borderRadius: '999px', fontWeight: 500 }}>
                    Small Batch · Fresh Stock
                  </span>
                </div>

                <h1 className="heading-style-2" style={{ margin: 0 }}>
                  {product.name}
                </h1>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
                  <span className="heading-style-3" style={{ color: '#9c4f35', margin: 0 }}>
                    {computedPriceCents > 0
                      ? `Rs. ${(computedPriceCents / 100).toFixed(0)}`
                      : 'Price on request'}
                  </span>
                  {product.pack_size && (
                    <span style={{ fontSize: '0.85rem', color: '#8e8e8e' }}>
                      {product.pack_size}
                    </span>
                  )}
                </div>

                <p className="text-color-body" style={{ fontSize: '1.02rem', lineHeight: 1.65, margin: 0 }}>
                  {product.description}
                </p>

                {/* Pack Variant Selector */}
                <div>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#505050', marginBottom: '0.6rem', fontWeight: 500 }}>
                    Choose Pack Option
                  </div>
                  <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                    {PACK_OPTIONS.map((opt) => {
                      const active = packId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPackId(opt.id)}
                          style={{
                            padding: '0.6rem 1.15rem',
                            borderRadius: '100rem',
                            border: active ? '1.5px solid #181615' : '1px solid #d8d6c5',
                            background: active ? '#181615' : '#fff',
                            color: active ? '#fff' : '#181615',
                            cursor: 'pointer',
                            fontSize: '0.88rem',
                            transition: 'all 180ms ease',
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Selector */}
                <div>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#505050', marginBottom: '0.6rem', fontWeight: 500 }}>
                    Quantity
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '1rem',
                      background: '#fff',
                      border: '1px solid #d8d6c5',
                      borderRadius: '100rem',
                      padding: '0.35rem 0.75rem',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      style={{ border: 'none', background: 'transparent', fontSize: '1.25rem', cursor: 'pointer', padding: '0 0.4rem' }}
                    >
                      −
                    </button>
                    <span style={{ minWidth: '1.5rem', textAlign: 'center', fontWeight: 600 }}>{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      style={{ border: 'none', background: 'transparent', fontSize: '1.25rem', cursor: 'pointer', padding: '0 0.4rem' }}
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Primary CTAs */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => handleAddToBag(false)}
                    className="primary-button w-button"
                    style={{ padding: '0.95rem 1.25rem', borderRadius: '100rem', border: 'none', cursor: 'pointer', fontSize: '0.95rem' }}
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddToBag(true)}
                    style={{
                      padding: '0.95rem 1.25rem',
                      borderRadius: '100rem',
                      border: '1.5px solid #181615',
                      background: '#181615',
                      color: '#fff',
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      fontWeight: 500,
                    }}
                  >
                    Buy Now
                  </button>
                </div>

                <Link
                  href="/contact"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '0.85rem 1.25rem',
                    borderRadius: '100rem',
                    border: '1px solid #d8d6c5',
                    background: '#fff',
                    color: '#181615',
                    textDecoration: 'none',
                    fontSize: '0.9rem',
                    fontWeight: 500,
                  }}
                >
                  Order Enquiry / Bulk &amp; Gift Hamper on WhatsApp
                </Link>

                {/* Info Tabs */}
                <div style={{ marginTop: '1rem', background: '#fff', borderRadius: '1rem', border: '1px solid #d8d6c5', overflow: 'hidden' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: '1px solid #ebeadc' }}>
                    {([
                      ['description', 'Description'],
                      ['ingredients', 'Ingredients'],
                      ['shipping', 'Delivery'],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        style={{
                          padding: '0.85rem 0.5rem',
                          border: 'none',
                          borderBottom: activeTab === key ? '2px solid #9c4f35' : '2px solid transparent',
                          background: activeTab === key ? '#faf9f5' : '#fff',
                          color: activeTab === key ? '#181615' : '#8e8e8e',
                          fontWeight: activeTab === key ? 600 : 400,
                          fontSize: '0.86rem',
                          cursor: 'pointer',
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div style={{ padding: '1.25rem 1.4rem', fontSize: '0.92rem', lineHeight: 1.65, color: '#505050' }}>
                    {activeTab === 'description' && (
                      <p style={{ margin: 0 }}>
                        {product.description} Prepared in small batches by the tribal women producers of Kalvarayan Hills to preserve authentic Tamil kitchen taste and honest quality.
                      </p>
                    )}
                    {activeTab === 'ingredients' && (
                      <p style={{ margin: 0 }}>
                        Hill-grown natural ingredients with traditional preparation and clean, honest packing. Exact ingredient breakdown &amp; shelf life printed on each pack label (FSSAI details to be confirmed).
                      </p>
                    )}
                    {activeTab === 'shipping' && (
                      <p style={{ margin: 0 }}>
                        Carefully packed to protect jars and pouches during transit. Free shipping on orders over Rs. 1,000 / $100, or use code <strong>LUNESA20</strong> at checkout for 20% off your first order.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Related Products */}
            {related.length > 0 && (
              <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <h2 className="heading-style-3" style={{ margin: 0 }}>
                    You may also <em className="heading-accent">like</em>
                  </h2>
                  <Link href="/products" style={{ color: '#9c4f35', fontWeight: 500, textDecoration: 'underline' }}>
                    View all products
                  </Link>
                </div>

                <div className="khn-products-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1.25rem' }}>
                  {related.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/products/${item.slug}`}
                      prefetch={true}
                      style={{
                        textDecoration: 'none',
                        color: 'inherit',
                        background: '#fff',
                        borderRadius: '1rem',
                        border: '1px solid #d8d6c5',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div style={{ aspectRatio: '4/4.2', background: '#f0efe5' }}>
                        <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div style={{ padding: '1rem', display: 'grid', gap: '0.35rem' }}>
                        <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8e8e8e' }}>
                          {item.category}
                        </span>
                        <strong style={{ fontSize: '0.98rem' }}>{item.name}</strong>
                        <span style={{ color: '#9c4f35', fontWeight: 500, fontSize: '0.9rem' }}>
                          {item.price_cents > 0 ? `Rs. ${(item.price_cents / 100).toFixed(0)}` : 'Price on request'}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
