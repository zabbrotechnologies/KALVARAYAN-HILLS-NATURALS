import { test, expect } from '@playwright/test';

test.describe('Lunesa Full-Stack E-Commerce E2E', () => {
  test('Home page loads, scrolls smoothly, counters animate, menu has Products & Sign In', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('.section_hero')).toBeVisible();
    await expect(page.locator('.hero-heading')).toBeVisible();

    // Verify fonts loaded (Instrument Serif & Geist)
    await page.evaluate(() => document.fonts.ready);
    const loadedFonts = await page.evaluate(() =>
      [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family)
    );
    expect(loadedFonts.some((f) => f.includes('Instrument Serif'))).toBeTruthy();
    expect(loadedFonts.some((f) => f.includes('Geist'))).toBeTruthy();

    // Scroll to offer section & wait for GSAP counter animation to settle
    const initialY = await page.evaluate(() => window.scrollY);
    await page.locator('.offer-price-value').scrollIntoViewIfNeeded();
    const scrolledY = await page.evaluate(() => window.scrollY);
    expect(scrolledY).toBeGreaterThan(initialY);

    // Check offer card shows 20% OFF after counter finishes
    await expect(page.locator('.offer-price-value')).toHaveText('20%', { timeout: 6000 });

    // Open side menu & verify it is scrollable with Products & Sign In links
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.locator('.nav-menu-toggle').click();
    const menuPanel = page.locator('#site-menu');
    await expect(menuPanel.locator('a[href="/products"]')).toBeAttached();
    await expect(menuPanel.locator('a[href="/signin"]')).toBeAttached();
    const overflowY = await menuPanel.evaluate((el) => getComputedStyle(el).overflowY);
    expect(['auto', 'scroll']).toContain(overflowY);
    await page.locator('.nav-menu-toggle').click();

    // Check newsletter form submits via Express proxy
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    const emailInput = page.locator('.footer-form input[type="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill('playwright-test@lunesa.com');
      await page.locator('.footer-form input[type="submit"]').click();
      await expect(page.locator('.lunesa-newsletter-msg')).toBeVisible({ timeout: 10000 });
    }

    // No uncaught JS exceptions on home page
    expect(errors).toEqual([]);
  });

  test('Products page: search, category filter, sort, Add to Bag & Cart Drawer', async ({ page }) => {
    await page.goto('/products', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText('products');

    // Wait for product cards
    const cards = page.locator('.blog-card');
    await expect(cards.first()).toBeVisible();
    const allCount = await cards.count();
    expect(allCount).toBeGreaterThanOrEqual(9);

    // Filter by Skin Care
    await page.getByRole('button', { name: 'Skin Care' }).click();
    const skinCount = await cards.count();
    expect(skinCount).toBeGreaterThan(0);
    expect(skinCount).toBeLessThan(allCount);

    // Reset to All & Search
    await page.getByRole('button', { name: 'All' }).click();
    await page.getByLabel('Search products').fill('Vitamin C');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('Vitamin C Brightening Serum');

    // Add to bag opens Cart Drawer
    await cards.first().getByRole('button', { name: 'Add to bag' }).click();
    const drawer = page.getByRole('dialog', { name: 'Shopping bag' });
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('Your Bag (1)');

    // Increase quantity inside drawer
    await drawer.getByRole('button', { name: '+' }).click();
    await expect(drawer).toContainText('Your Bag (2)');
    await expect(drawer).toContainText('complimentary studio shipping');

    // Proceed to Checkout
    await drawer.getByRole('link', { name: 'Proceed to Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  });

  test('Full Checkout flow with LUNESA20 promo code', async ({ page }) => {
    // Seed cart via Products page
    await page.goto('/products', { waitUntil: 'domcontentloaded' });
    await page.locator('.blog-card').first().getByRole('button', { name: 'Add to bag' }).click();
    await page.getByRole('link', { name: 'Proceed to Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout/);

    // Apply promo code
    await page.getByPlaceholder('Promo code (LUNESA20)').fill('LUNESA20');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByText('20% off!')).toBeVisible();

    // Fill shipping details & place order
    await page.locator('#co-name').fill('Playwright Buyer');
    await page.locator('#co-email').fill('buyer@lunesa.com');
    await page.locator('#co-addr').fill('42 Velvet Avenue');
    await page.locator('#co-city').fill('Paris');
    await page.locator('#co-zip').fill('75001');
    await page.getByRole('button', { name: /Place Order/i }).click();

    await expect(page.getByText('Order Confirmed')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/LUN-/)).toBeVisible();
  });

  test('User Sign-In -> Account page -> Sign Out', async ({ page }) => {
    await page.goto('/signin', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Fill User Demo' }).click();
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();

    await expect(page).toHaveURL(/\/account/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: /Welcome/i })).toBeVisible();
    await expect(page.getByText('Order History')).toBeVisible();

    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL('/');
  });

  test('Admin Sign-In -> Dashboard KPIs, Tabs, Add & Delete Product', async ({ page }) => {
    await page.goto('/signin', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Fill Admin Demo' }).click();
    await page.getByRole('button', { name: 'Sign in as Admin' }).click();

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: /Studio Dashboard/i })).toBeVisible();
    await expect(page.getByText('Total Revenue')).toBeVisible();

    // Add a temporary product & verify it appears
    await page.getByPlaceholder('Product name').fill('Test Rose Mist');
    await page.getByPlaceholder('Price ($)').fill('39');
    await page.getByRole('button', { name: 'Add Product' }).click();
    await expect(page.getByText('Test Rose Mist')).toBeVisible({ timeout: 10000 });

    // Clean up temporary product (use exact row button)
    await page.getByRole('button', { name: 'Delete' }).first().click();
    await page.waitForTimeout(400);

    // Switch to Orders & Bookings tabs
    await page.getByRole('button', { name: 'orders' }).click();
    await expect(page.getByRole('button', { name: 'orders' })).toBeVisible();
    await page.getByRole('button', { name: 'bookings' }).click();
    await expect(page.getByRole('button', { name: 'bookings' })).toBeVisible();
  });

  test('Contact Booking form submits successfully', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    await page.locator('#booking-name').fill('Playwright Guest');
    await page.locator('#booking-email').fill('guest@lunesa.com');
    await page.locator('#booking-service').selectOption('Facial Rituals');
    await page.getByRole('button', { name: 'Request booking' }).click();
    await expect(page.getByText(/appointment request has been received/i)).toBeVisible({ timeout: 10000 });
  });

  test('Responsiveness check: no horizontal overflow on Desktop (1440px), Tablet (768px), Mobile (390px)', async ({ page }) => {
    const viewports = [
      { name: 'Desktop', width: 1440, height: 900 },
      { name: 'Tablet', width: 768, height: 1024 },
      { name: 'Mobile', width: 390, height: 844 },
    ];
    const routes = ['/', '/products', '/signin', '/contact'];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of routes) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(300);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `${vp.name} overflow on ${route}: ${overflow}px`).toBeLessThanOrEqual(2);
      }
    }
  });
});
