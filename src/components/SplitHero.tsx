'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

interface HeroTile {
  id: string;
  src: string;
  alt: string;
  /** Outward drift multiplier [x, y] in vw/vh as user scrolls */
  dx: number;
  dy: number;
  scale?: number;
}

const HERO_TILES: HeroTile[] = [
  { id: '01', src: '/images/img-01.jpeg', alt: 'Honey Amla jar', dx: -18, dy: -16, scale: 1.08 },
  { id: '02', src: '/images/img-02.jpeg', alt: 'Groundnut Oil', dx: -14, dy: -4, scale: 1.04 },
  { id: '03', src: '/images/img-03.jpeg', alt: 'Honey Jackfruit', dx: -20, dy: 8, scale: 1.1 },
  { id: '04', src: '/images/img-04.jpeg', alt: 'Dry Fruit Mix', dx: -8, dy: 20, scale: 1.05 },
  { id: '05', src: '/images/img-05.jpeg', alt: 'Special Round Jar', dx: -16, dy: 16, scale: 1.06 },
  { id: '06', src: '/images/img-06.jpeg', alt: 'Black Rice', dx: 10, dy: 20, scale: 1.05 },
  { id: '07', src: '/images/img-07.jpeg', alt: 'Royal Gulkand', dx: 16, dy: 14, scale: 1.08 },
  { id: '08', src: '/images/img-08.jpeg', alt: 'Red Rice', dx: 22, dy: 6, scale: 1.1 },
  { id: '09', src: '/images/img-09.jpeg', alt: 'Kollu Podi', dx: 20, dy: -12, scale: 1.06 },
  { id: '10', src: '/images/img-10.jpeg', alt: 'Aval', dx: 14, dy: -20, scale: 1.08 },
  { id: '11', src: '/images/img-11.jpeg', alt: 'Rasam Podi', dx: 14, dy: -4, scale: 1.04 },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function StarIcon({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 0C6.4 3.2 8.8 5.6 12 6C8.8 6.4 6.4 8.8 6 12C5.6 8.8 3.2 6.4 0 6C3.2 5.6 5.6 3.2 6 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function SplitHero() {
  const areaRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const gapRef = useRef<HTMLSpanElement | null>(null);
  const gapImgRef = useRef<HTMLImageElement | null>(null);
  const gapOverlayRef = useRef<HTMLSpanElement | null>(null);
  const gapCaptionRef = useRef<HTMLSpanElement | null>(null);
  const lineTopRef = useRef<HTMLSpanElement | null>(null);
  const lineMidRef = useRef<HTMLSpanElement | null>(null);
  const btnWrapRef = useRef<HTMLDivElement | null>(null);
  const leftWordRef = useRef<HTMLSpanElement | null>(null);
  const rightWordRef = useRef<HTMLSpanElement | null>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const { openCart, totalItems } = useCart();

  // Close drawer on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  // Lock background scroll when menu is open
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  // Keep the floating navbar positioned cleanly below the announcement bar at scrollY=0,
  // then smoothly locked at top: 0 over every section as the user scrolls.
  useEffect(() => {
    let rafId = 0;
    const syncNavTop = () => {
      const nav = navRef.current;
      if (!nav) return;
      const bar = document.querySelector<HTMLElement>('.announcement-bar');
      const offset = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
      nav.style.top = `${offset}px`;
    };
    const onScrollOrResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(syncNavTop);
    };
    syncNavTop();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  // Scroll-driven split-open animation (matches reference Cubekit pinned hero)
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const applyProgress = (rawProgress: number) => {
      const p = clamp01(rawProgress);
      const isMobile = window.innerWidth <= 767;
      const isTablet = window.innerWidth > 767 && window.innerWidth <= 991;

      // 1. Expanding center image window
      const expandT = easeInOutCubic(clamp01((p - 0.04) / 0.72));
      const maxGapW = isMobile
        ? Math.min(window.innerWidth * 0.88, 360)
        : isTablet
          ? Math.min(window.innerWidth * 0.78, 680)
          : Math.min(window.innerWidth * 0.68, 980);
      const maxGapH = isMobile
        ? Math.min(window.innerHeight * 0.44, 340)
        : Math.min(window.innerHeight * 0.64, 580);
      const baseGapH = isMobile ? 36 : isTablet ? 56 : 74;

      if (gapRef.current) {
        const w = lerp(0, maxGapW, expandT);
        const h = lerp(baseGapH, maxGapH, expandT);
        const radius = lerp(4, 16, expandT);
        gapRef.current.style.width = `${w}px`;
        gapRef.current.style.height = `${h}px`;
        gapRef.current.style.borderRadius = `${radius}px`;
      }

      if (gapImgRef.current) {
        gapImgRef.current.style.transform = `scale(${lerp(1.18, 1.0, expandT)})`;
      }

      // 2. Overlay & caption reveal inside opened window
      const captionT = easeOutCubic(clamp01((p - 0.44) / 0.34));
      if (gapOverlayRef.current) {
        gapOverlayRef.current.style.opacity = `${lerp(0.15, 0.48, captionT)}`;
      }
      if (gapCaptionRef.current) {
        gapCaptionRef.current.style.opacity = `${captionT}`;
        gapCaptionRef.current.style.transform = `translate(0, calc(-50% + ${lerp(18, 0, captionT)}px))`;
      }

      // 3. Fade & lift top lines and button as the gap opens
      const fadeOutT = easeOutCubic(clamp01(p / 0.32));
      const invFade = 1 - fadeOutT;

      if (lineTopRef.current) {
        lineTopRef.current.style.opacity = `${invFade}`;
        lineTopRef.current.style.transform = `translate3d(0, ${lerp(0, -48, fadeOutT)}px, 0)`;
      }
      if (lineMidRef.current) {
        lineMidRef.current.style.opacity = `${invFade}`;
        lineMidRef.current.style.transform = `translate3d(0, ${lerp(0, -28, fadeOutT)}px, 0)`;
      }
      if (btnWrapRef.current) {
        btnWrapRef.current.style.opacity = `${invFade}`;
        btnWrapRef.current.style.transform = `translate3d(0, ${lerp(0, 36, fadeOutT)}px, 0)`;
        btnWrapRef.current.style.pointerEvents = invFade < 0.2 ? 'none' : 'auto';
      }

      // Slight horizontal fade on side words when image reaches max width
      const wordsFade = clamp01((p - 0.58) / 0.28);
      if (leftWordRef.current) {
        leftWordRef.current.style.opacity = `${lerp(1, isMobile ? 0 : 0.2, wordsFade)}`;
      }
      if (rightWordRef.current) {
        rightWordRef.current.style.opacity = `${lerp(1, isMobile ? 0 : 0.2, wordsFade)}`;
      }

      // 4. Scatter floating tiles outward with parallax
      const scatterT = easeOutCubic(clamp01(p / 0.85));
      HERO_TILES.forEach((tile, idx) => {
        const el = tileRefs.current[idx];
        if (!el) return;
        const x = tile.dx * scatterT;
        const y = tile.dy * scatterT;
        const sc = lerp(1, tile.scale || 1.08, scatterT);
        const op = lerp(1, 0, clamp01((p - 0.28) / 0.52));
        el.style.transform = `translate3d(${x}vw, ${y}vh, 0) scale(${sc})`;
        el.style.opacity = `${op}`;
      });
    };

    if (prefersReduced) {
      applyProgress(0);
      return;
    }

    const update = () => {
      const rect = area.getBoundingClientRect();
      const scrollable = Math.max(1, area.offsetHeight - window.innerHeight);
      const progress = clamp01(-rect.top / scrollable);
      applyProgress(progress);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleAnchorClick = (hash: string) => {
    setMenuOpen(false);
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (!target) return;
    const lenis = (window as unknown as { lenis?: { scrollTo: (t: HTMLElement) => void } }).lenis;
    if (lenis?.scrollTo) {
      lenis.scrollTo(target);
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Persistent Floating Navbar — stays on top of every section without affecting animations */}
      <header ref={navRef} className="khn-hero-nav">
        <Link href="/" className="khn-hero-brand" aria-label="Kalvarayan Hills Naturals home">
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6ab01f008accdba58194a761_lunera-logo-mark-dark.svg"
            width={26}
            height={30}
            alt="Kalvarayan Hills Naturals logo"
            className="khn-hero-brand-icon"
          />
          <span className="khn-hero-brand-text">Kalvarayan</span>
        </Link>

        <div className="khn-hero-nav-actions">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="khn-hero-menu"
            className={`khn-hero-menu-btn ${menuOpen ? 'is-open' : ''}`}
          >
            <span className="khn-hero-menu-line" />
            <span className="khn-hero-menu-line" />
          </button>
        </div>
      </header>

      {/* Slide-out Menu Overlay */}
      {menuOpen && (
        <div
          className="khn-hero-drawer-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        id="khn-hero-menu"
        aria-label="Main menu"
        aria-hidden={!menuOpen}
        data-lenis-prevent=""
        className={`khn-hero-drawer ${menuOpen ? 'is-open' : ''}`}
      >
        <div className="khn-hero-drawer-inner">
          <nav className="khn-hero-drawer-links">
            <Link href="/" onClick={() => setMenuOpen(false)} className="khn-hero-drawer-link">
              <StarIcon className="khn-hero-drawer-star" />
              <span>Home</span>
            </Link>
            <button
              type="button"
              onClick={() => handleAnchorClick('#about-us')}
              className="khn-hero-drawer-link"
            >
              <StarIcon className="khn-hero-drawer-star" />
              <span>About Us</span>
            </button>
            <Link href="/products" onClick={() => setMenuOpen(false)} className="khn-hero-drawer-link">
              <StarIcon className="khn-hero-drawer-star" />
              <span>Products</span>
            </Link>
            <Link href="/contact" onClick={() => setMenuOpen(false)} className="khn-hero-drawer-link">
              <StarIcon className="khn-hero-drawer-star" />
              <span>Contact Us</span>
            </Link>
            <Link
              href={user ? '/account' : '/signin'}
              onClick={() => setMenuOpen(false)}
              className="khn-hero-drawer-link"
            >
              <StarIcon className="khn-hero-drawer-star" />
              <span>{user ? 'Account' : 'Sign In'}</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openCart();
              }}
              className="khn-hero-drawer-link"
            >
              <StarIcon className="khn-hero-drawer-star" />
              <span>Bag ({totalItems})</span>
            </button>
          </nav>

          <div className="khn-hero-drawer-footer">
            <div className="khn-hero-drawer-actions">
              <Link
                href="/products"
                onClick={() => setMenuOpen(false)}
                className="khn-ref-btn"
              >
                <span className="khn-ref-btn-mask">
                  <span className="khn-ref-btn-text is-main">Shop Products</span>
                  <span className="khn-ref-btn-text is-clone" aria-hidden="true">
                    Shop Products
                  </span>
                </span>
                <StarIcon className="khn-ref-btn-icon" />
              </Link>
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="khn-ref-btn is-outline"
              >
                <span className="khn-ref-btn-mask">
                  <span className="khn-ref-btn-text is-main">Order on WhatsApp</span>
                  <span className="khn-ref-btn-text is-clone" aria-hidden="true">
                    Order on WhatsApp
                  </span>
                </span>
                <StarIcon className="khn-ref-btn-icon" />
              </Link>
            </div>
            <p className="khn-hero-drawer-copy">
              © 2026 Kalvarayan Hills Naturals. All rights reserved.
            </p>
          </div>
        </div>
      </aside>

      <div ref={areaRef} className="khn-home-hero-area">
        {/* Pinned Split-Open Hero Stage */}
        <section className="khn-split-hero">

        {/* 11 Floating surrounding tiles */}
        <div className="khn-hero-tiles" aria-hidden="true">
          {HERO_TILES.map((tile, idx) => (
            <div
              key={tile.id}
              ref={(el) => {
                tileRefs.current[idx] = el;
              }}
              className={`khn-hero-tile is-${tile.id}`}
            >
              <img src={tile.src} alt={tile.alt} className="khn-hero-tile-img" loading="eager" />
            </div>
          ))}
        </div>

        {/* Center Pinned Headline + Expanding Image Gap */}
        <div className="khn-split-hero-inner">
          <div className="khn-split-hero-content">
            <div className="khn-split-title-wrap">
              <h1 className="khn-split-heading">
                <span ref={lineTopRef} className="khn-split-line is-top">
                  Natural foods from
                </span>
                <span ref={lineMidRef} className="khn-split-line">
                  Kalvarayan Hills for
                </span>
                <span className="khn-split-line-main">
                  <span ref={leftWordRef} className="khn-split-word">
                    pure
                  </span>
                  <span ref={gapRef} aria-hidden="true" className="khn-split-gap">
                    <img
                      ref={gapImgRef}
                      src="/images/img-22.jpeg"
                      alt="Kalvarayan Hills Naturals traditional hill food products"
                      className="khn-split-gap-img"
                    />
                    <span ref={gapOverlayRef} className="khn-split-gap-overlay" />
                    <span ref={gapCaptionRef} className="khn-split-gap-caption">
                      From the Hills, To Your Home
                    </span>
                  </span>
                  <span ref={rightWordRef} className="khn-split-word">
                    living
                  </span>
                </span>
              </h1>
            </div>

            <div ref={btnWrapRef} className="khn-split-btn-wrap">
              <Link href="/products" className="khn-ref-btn">
                <span className="khn-ref-btn-mask">
                  <span className="khn-ref-btn-text is-main">Shop Products</span>
                  <span className="khn-ref-btn-text is-clone" aria-hidden="true">
                    Shop Products
                  </span>
                </span>
                <StarIcon className="khn-ref-btn-icon" />
              </Link>
            </div>
          </div>
        </div>
        </section>
      </div>
    </>
  );
}
