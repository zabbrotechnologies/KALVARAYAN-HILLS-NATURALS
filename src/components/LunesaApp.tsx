'use client';

import { useEffect, useRef } from 'react';
import pageHtml from '@/data/pageHtml.json';
import HeroThreeCanvas from './HeroThreeCanvas';

const SCRIPT_CHAIN = [
  {
    src: 'https://cdn.prod.website-files.com/gsap/3.15.0/gsap.min.js',
  },
  {
    src: 'https://cdn.prod.website-files.com/gsap/3.15.0/ScrollTrigger.min.js',
  },
  {
    src: 'https://cdn.prod.website-files.com/gsap/3.15.0/SplitText.min.js',
  },
  {
    src: 'https://cdn.prod.website-files.com/gsap/3.15.0/Observer.min.js',
  },
  {
    src: 'https://unpkg.com/lenis@1.3.1/dist/lenis.min.js',
  },
  {
    src: 'https://d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js?site=6a9a97469ce9dca98b513f6b',
    integrity: 'sha256-9/aliU8dGd2tb6OSsuzixeV4y/faTqgFtohetphbbj0=',
    crossOrigin: 'anonymous',
  },
  {
    src: 'https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/js/webflow.schunk.6f1fc9f94a83f443.js',
    integrity: 'sha384-tQ3oIiJxkWveSBlZlLaN/0z4ByDZL0ufXwPnLmHyQHFgKmyL0gTz2kpposdDv+sT',
    crossOrigin: 'anonymous',
  },
  {
    src: 'https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/js/webflow.c3486975.f5e7f009214b5754.js',
    integrity: 'sha384-hU9c4NyXuBIgnBzogjgB4kWCtOTJbjQ+IdCTzNPY3yCJ5BgwnVXHkbS+attU+k6v',
    crossOrigin: 'anonymous',
  },
];

function loadScriptOnce(entry: {
  src: string;
  integrity?: string;
  crossOrigin?: string;
}): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${entry.src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = entry.src;
    script.async = false;
    if (entry.integrity) script.integrity = entry.integrity;
    if (entry.crossOrigin) script.crossOrigin = entry.crossOrigin;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });
}

function initOriginalLunesaAnimations() {
  const w = window as unknown as Record<string, unknown>;
  const gsap = w.gsap as {
    registerPlugin: (...args: unknown[]) => void;
    config: (cfg: Record<string, unknown>) => void;
    from: (target: string, vars: Record<string, unknown>) => void;
    delayedCall: (delay: number, fn: () => void) => void;
    ticker: {
      add: (fn: (time: number) => void) => void;
      lagSmoothing: (val: number) => void;
    };
  } | undefined;
  const ScrollTrigger = w.ScrollTrigger as {
    sort: () => void;
    refresh: () => void;
    update: () => void;
  } | undefined;
  const Lenis = w.Lenis as
    | (new (opts: Record<string, unknown>) => {
        raf: (t: number) => void;
        on: (ev: string, fn: () => void) => void;
      })
    | undefined;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const countersBooted = Boolean(w.__lunesaCountersBooted);

  // 1. Lenis smooth scroll driven by GSAP ticker
  if (gsap && Lenis && !prefersReduced && !w.lenis) {
    const lenis = new Lenis({
      smoothWheel: true,
      lerp: 0.1,
      wheelMultiplier: 1,
      infinite: false,
      autoRaf: false,
    });
    w.lenis = lenis;
    gsap.ticker.add((time: number) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
    if (ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
    }
  }

  // 2. GSAP scroll-triggered counters (run once with exact original timings)
  if (gsap && ScrollTrigger && !prefersReduced && !countersBooted) {
    w.__lunesaCountersBooted = true;
    const num = document.querySelector('[data-counter-number]');
    if (num) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.config({ nullTargetWarn: false });
      gsap.from('.intro-stat-number [data-counter-number=""]', {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.intro-stat-number', start: 'top 70%', once: true },
      });
      gsap.from('.intro-stat-number [data-counter-number="decimal"]', {
        textContent: 0,
        snap: { textContent: 0.1 },
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.intro-stat-number', start: 'top 70%', once: true },
      });
      gsap.from('.offer-price-value [data-counter-number]', {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.offer-price-value', start: 'top bottom', once: true },
      });
      gsap.from('.stat-number [data-counter-number]', {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.stat-number', start: 'top bottom', once: true },
      });
      gsap.from('.hero-stat-number [data-counter-number=""]', {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.8,
        delay: 0.6,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.hero-stat-number', start: 'top bottom', once: true },
      });
      gsap.from('.hero-stat-number [data-counter-number="decimal"]', {
        textContent: 0,
        snap: { textContent: 0.1 },
        duration: 1.8,
        delay: 0.6,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.hero-stat-number', start: 'top bottom', once: true },
      });
    }

    // 3. Re-sort & refresh ScrollTrigger positions as lazy images settle
    const sortAndRefresh = () => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };
    gsap.delayedCall(0.2, sortAndRefresh);
    gsap.delayedCall(1, sortAndRefresh);
    gsap.delayedCall(2.5, sortAndRefresh);
    gsap.delayedCall(5, sortAndRefresh);

    // 4. Enable full smooth scroll-reveal & stagger animations on mobile (<= 767px)
    if (window.matchMedia('(max-width: 767px)').matches) {
      // Duplicate intro-arc images once so the horizontal marquee loops seamlessly
      const arc = document.querySelector<HTMLElement>('.section_intro .intro-arc');
      if (arc && !arc.dataset.mobileLoopReady) {
        arc.dataset.mobileLoopReady = 'true';
        const originals = Array.from(arc.querySelectorAll('img'));
        originals.forEach((img) => {
          const clone = img.cloneNode(true) as HTMLImageElement;
          clone.setAttribute('aria-hidden', 'true');
          arc.appendChild(clone);
        });
      }

      // Smooth fade-up animations for all mobile sections & cards
      const revealTargets = [
        '.section_products .blog-card',
        '.section_offer .offer-stat-card',
        '.section_offer .offer-price-card',
        '.section_services .services-grid-item',
        '.section_why-choose .feature-item',
        '.section_stylists .member-card',
        '.section_pricing .pricing-card',
        '.section_transformations .compare-card',
        '.section_blog .blog-card',
        '.section_location .location-card',
      ];
      revealTargets.forEach((selector) => {
        const els = document.querySelectorAll(selector);
        if (!els.length) return;
        gsap.from(selector, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          stagger: 0.08,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: els[0],
            start: 'top 90%',
            once: true,
          },
        });
      });

      // Gentle scale-in on hero & section headings for mobile
      gsap.from('.section_hero .hero-heading, .section_hero .button-wrapper', {
        y: 22,
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }
  }
}

export default function LunesaApp() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bootedRef = useRef(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // Ensure side menu panel scrolls independently of Lenis smooth scroll
    const siteMenu = root.querySelector<HTMLElement>('#site-menu, .nav-menu-panel');
    if (siteMenu) {
      siteMenu.setAttribute('data-lenis-prevent', '');
      siteMenu.setAttribute('data-lenis-prevent-wheel', '');
      siteMenu.setAttribute('data-lenis-prevent-touch', '');
    }

    // Smooth-scroll in-page anchor links inside the menu & close the menu panel
    const onMenuAnchorClick = (e: Event) => {
      const target = (e.currentTarget as HTMLAnchorElement).getAttribute('href') || '';
      if (target.startsWith('/#')) {
        const el = document.getElementById(target.slice(2));
        if (el) {
          e.preventDefault();
          const toggle = root.querySelector<HTMLButtonElement>('.nav-menu-toggle');
          toggle?.click();
          const lenis = (window as unknown as { lenis?: { scrollTo: (t: HTMLElement) => void } }).lenis;
          if (lenis?.scrollTo) {
            lenis.scrollTo(el);
          } else {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }
    };
    const menuLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('.nav-menu-link[href^="/#"]'));
    menuLinks.forEach((a) => a.addEventListener('click', onMenuAnchorClick));

    // Add Webflow JS detection classes on <html> (required for IX3 animations)
    const docEl = document.documentElement;
    if (!docEl.classList.contains('w-mod-js')) {
      docEl.classList.add('w-mod-js');
    }
    if ('ontouchstart' in window && !docEl.classList.contains('w-mod-touch')) {
      docEl.classList.add('w-mod-touch');
    }

    // Load original Webflow IX3 + GSAP + ScrollTrigger + SplitText + Observer + Lenis sequentially
    if (!bootedRef.current) {
      bootedRef.current = true;
      (async () => {
        for (const entry of SCRIPT_CHAIN) {
          await loadScriptOnce(entry);
        }
        const w = window as unknown as { Webflow?: Array<() => void> };
        w.Webflow ||= [];
        initOriginalLunesaAnimations();
        w.Webflow.push(() => {
          initOriginalLunesaAnimations();
        });
      })();
    }

    // Wire footer newsletter form -> Express API -> Neon Postgres
    const form = root.querySelector<HTMLFormElement>('.footer-form');
    const onFormSubmit = async (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      if (!form) return;

      const emailInput = form.querySelector<HTMLInputElement>('input[type="email"]');
      const submitBtn = form.querySelector<HTMLInputElement>('input[type="submit"]');
      const email = emailInput?.value.trim() || '';
      if (!email) return;

      const existingMsg = form.parentElement?.querySelector('.lunesa-newsletter-msg');
      existingMsg?.remove();

      const msgEl = document.createElement('div');
      msgEl.className = 'lunesa-newsletter-msg';

      const originalLabel = submitBtn?.value || 'Subscribe';
      if (submitBtn) {
        submitBtn.value = 'Subscribing…';
        submitBtn.disabled = true;
      }

      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          msgEl.classList.add('is-success');
          msgEl.textContent =
            data.message || 'Thank you for subscribing to Lunesa updates.';
          if (emailInput) emailInput.value = '';
        } else {
          msgEl.classList.add('is-error');
          msgEl.textContent =
            data.error || 'Could not subscribe right now. Please try again.';
        }
      } catch {
        msgEl.classList.add('is-error');
        msgEl.textContent =
          'Unable to reach server. Make sure the Express API is running.';
      } finally {
        if (submitBtn) {
          submitBtn.value = originalLabel;
          submitBtn.disabled = false;
        }
        form.parentElement?.appendChild(msgEl);
      }
    };

    // Use capture phase so our API handler runs before Webflow's default form handler
    form?.addEventListener('submit', onFormSubmit, true);

    return () => {
      form?.removeEventListener('submit', onFormSubmit, true);
      menuLinks.forEach((a) => a.removeEventListener('click', onMenuAnchorClick));
    };
  }, []);

  return (
    <div ref={rootRef} className="page-wrapper">
      <div dangerouslySetInnerHTML={{ __html: pageHtml.announcementBar }} />
      <main className="main-wrapper">
        <section className="section_hero">
          <HeroThreeCanvas />
          <div
            style={{ display: 'contents' }}
            dangerouslySetInnerHTML={{ __html: pageHtml.heroInner }}
          />
        </section>
        <div
          style={{ display: 'contents' }}
          dangerouslySetInnerHTML={{ __html: pageHtml.afterHeroHtml }}
        />
      </main>
      <div
        style={{ display: 'contents' }}
        dangerouslySetInnerHTML={{ __html: pageHtml.footerHtml }}
      />
    </div>
  );
}
