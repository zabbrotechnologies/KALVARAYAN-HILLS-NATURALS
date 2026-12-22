require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { sql, isDatabaseConfigured } = require('./db/client');

const app = express();
const PORT = process.env.PORT || 4000;
const AUTH_SECRET = process.env.AUTH_SECRET || 'lunesa-dev-secret-change-in-production';

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json({ limit: '15mb' }));

// ---------- Security Helpers (Node built-in crypto) ----------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${body}`).digest('base64url');
  if (sig !== expected) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function getAuthUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
  return verifyToken(token);
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  req.user = user;
  next();
}

// ---------- In-Memory Fallback Store (when DATABASE_URL is not configured) ----------
const memoryStore = {
  users: [
    {
      id: 1,
      name: 'Lunesa Admin',
      email: 'admin@lunesa.com',
      password_hash: hashPassword('Admin123!'),
      role: 'admin',
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      name: 'Clara Fontaine',
      email: 'user@lunesa.com',
      password_hash: hashPassword('User123!'),
      role: 'user',
      created_at: new Date().toISOString(),
    },
  ],
  products: [
    { id: 1, slug: 'groundnut-oil', name: 'Groundnut Oil', category: 'Oils', price_cents: 0, original_price_cents: null, stock: 30, badge: 'Traditional', featured: true, image_url: '/images/img-02.jpeg', description: 'Traditional groundnut oil pressed for rich everyday Tamil cooking flavour.' },
    { id: 2, slug: 'honey-amla', name: 'Honey Amla', category: 'Honey Jars', price_cents: 10000, original_price_cents: null, stock: 40, badge: 'Bestseller', featured: true, image_url: '/images/img-01.jpeg', description: 'Fresh hill amla soaked in pure Kalvarayan honey for daily wellness.' },
    { id: 3, slug: 'honey-jackfruit', name: 'Honey Jackfruit', category: 'Honey Jars', price_cents: 10000, original_price_cents: null, stock: 35, badge: null, featured: true, image_url: '/images/img-03.jpeg', description: 'Ripe hill jackfruit preserved in natural honey with traditional sweet taste.' },
    { id: 4, slug: 'dry-fruit-mix', name: 'Dry Fruit Mix', category: 'Sweet & Dry Fruit', price_cents: 10000, original_price_cents: null, stock: 28, badge: 'Gift Ready', featured: true, image_url: '/images/img-04.jpeg', description: 'Wholesome roasted dry fruits blended for snacking, dessert and gifting.' },
    { id: 5, slug: 'royal-gulkand', name: 'Royal Gulkand', category: 'Sweet & Dry Fruit', price_cents: 10000, original_price_cents: null, stock: 25, badge: null, featured: false, image_url: '/images/img-07.jpeg', description: 'Slow-crafted fragrant rose petal preserve made in small batches.' },
    { id: 6, slug: 'special-round-jar', name: 'Special Round Jar', category: 'Sweet & Dry Fruit', price_cents: 10000, original_price_cents: null, stock: 20, badge: 'New', featured: false, image_url: '/images/img-05.jpeg', description: 'Small batch Kalvarayan Hills preserve — confirm exact name and ingredients.' },
    { id: 7, slug: 'rasam-podi', name: 'Rasam Podi', category: 'Podi Varieties', price_cents: 6500, original_price_cents: null, stock: 50, badge: 'Homestyle', featured: true, image_url: '/images/img-11.jpeg', description: 'Aromatic homemade rasam spice powder with roasted hill pepper and jeera.' },
    { id: 8, slug: 'kollu-podi', name: 'Kollu Podi', category: 'Podi Varieties', price_cents: 0, original_price_cents: null, stock: 45, badge: null, featured: false, image_url: '/images/img-09.jpeg', description: 'Traditional roasted horse gram podi packed with homely flavour.' },
    { id: 9, slug: 'red-rice', name: 'Red Rice', category: 'Traditional Rice', price_cents: 12000, original_price_cents: null, stock: 32, badge: null, featured: false, image_url: '/images/img-08.jpeg', description: 'Unpolished heirloom red rice suited for hearty everyday Tamil meals.' },
    { id: 10, slug: 'black-rice', name: 'Black Rice', category: 'Traditional Rice', price_cents: 13000, original_price_cents: null, stock: 30, badge: 'Heirloom', featured: true, image_url: '/images/img-06.jpeg', description: 'Traditional Kavuni black rice rich in natural goodness for pongal and meals.' },
    { id: 11, slug: 'aval', name: 'Aval', category: 'Aval & Combos', price_cents: 4000, original_price_cents: null, stock: 40, badge: null, featured: false, image_url: '/images/img-10.jpeg', description: 'Quick traditional breakfast aval prepared with honest small batch packing.' },
  ],
  orders: [],
  bookings: [],
  subscribers: [],
};

// ---------- Health ----------
app.get('/api/health', async (_req, res) => {
  if (!isDatabaseConfigured()) {
    return res.json({
      status: 'ok',
      database: 'not_configured',
      message: 'Running in in-memory demo mode. Set DATABASE_URL in .env to persist to Neon Lakebase Postgres.',
    });
  }
  try {
    await sql`SELECT 1 AS ok`;
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('Health check DB error:', err);
    res.status(503).json({ status: 'error', database: 'unreachable' });
  }
});

// ---------- Auth (Users & Admin) ----------
app.post('/api/auth/register', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const passwordHash = hashPassword(password);

  if (!isDatabaseConfigured()) {
    if (memoryStore.users.some((u) => u.email === email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const newUser = {
      id: memoryStore.users.length + 1,
      name,
      email,
      password_hash: passwordHash,
      role: 'user',
      created_at: new Date().toISOString(),
    };
    memoryStore.users.push(newUser);
    const publicUser = { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role };
    const token = signToken(publicUser);
    return res.status(201).json({ source: 'demo', token, user: publicUser });
  }

  try {
    const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const [row] = await sql`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (${name}, ${email}, ${passwordHash}, 'user')
      RETURNING id, name, email, role
    `;
    const token = signToken(row);
    res.status(201).json({ source: 'neon', token, user: row });
  } catch (err) {
    console.error('POST /api/auth/register error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const requestedRole = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'user' ? 'user' : null;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  if (!isDatabaseConfigured()) {
    const user = memoryStore.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (requestedRole === 'admin' && user.role !== 'admin') {
      return res.status(403).json({ error: 'This account does not have admin privileges.' });
    }
    const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = signToken(publicUser);
    return res.json({ source: 'demo', token, user: publicUser });
  }

  try {
    const rows = await sql`SELECT id, name, email, password_hash, role FROM users WHERE email = ${email}`;
    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (requestedRole === 'admin' && user.role !== 'admin') {
      return res.status(403).json({ error: 'This account does not have admin privileges.' });
    }
    const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = signToken(publicUser);
    res.json({ source: 'neon', token, user: publicUser });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', (_req, res) => {
  res.json({ message: 'Signed out.' });
});

// ---------- Services ----------
app.get('/api/services', async (_req, res) => {
  if (!isDatabaseConfigured()) {
    return res.json({
      source: 'fallback',
      data: [
        { slug: 'bridal-beauty', title: 'Bridal Beauty', summary: 'Complete hair, makeup and skincare packages for your most important day.', image_url: '/images/img-15.jpeg', price_from_cents: 29000 },
        { slug: 'facial-rituals', title: 'Facial Rituals', summary: 'Restorative facials using premium products that renew your skin and calm your mind.', image_url: '/images/img-16.jpeg', price_from_cents: 12000 },
        { slug: 'hair-and-styling', title: 'Hair & Styling', summary: 'Precision cuts, balayage and styling tailored to your face shape, lifestyle and taste.', image_url: '/images/img-17.jpeg', price_from_cents: 9500 },
      ],
    });
  }
  try {
    const rows = await sql`SELECT id, slug, title, summary, image_url, price_from_cents FROM services ORDER BY id ASC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/services error:', err);
    res.status(500).json({ error: 'Failed to load services.' });
  }
});

// ---------- Products (Public + Admin CRUD) ----------
app.get('/api/products', async (_req, res) => {
  if (!isDatabaseConfigured()) {
    return res.json({ source: 'fallback', data: memoryStore.products });
  }
  try {
    const rows = await sql`SELECT id, slug, name, category, description, price_cents, stock, image_url FROM products ORDER BY id ASC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/products error:', err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

app.get('/api/products/:slugOrId', async (req, res) => {
  const key = String(req.params.slugOrId || '').trim();
  if (!key) return res.status(400).json({ error: 'Invalid product identifier.' });

  if (!isDatabaseConfigured()) {
    const item = memoryStore.products.find(
      (p) => p.slug === key || String(p.id) === key
    );
    if (!item) return res.status(404).json({ error: 'Product not found.' });
    return res.json({ source: 'fallback', data: item });
  }

  try {
    const numericId = Number(key);
    const rows = Number.isFinite(numericId)
      ? await sql`SELECT * FROM products WHERE slug = ${key} OR id = ${numericId} LIMIT 1`
      : await sql`SELECT * FROM products WHERE slug = ${key} LIMIT 1`;
    if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
    res.json({ source: 'neon', data: rows[0] });
  } catch (err) {
    console.error('GET /api/products/:slugOrId error:', err);
    res.status(500).json({ error: 'Failed to load product.' });
  }
});

app.post('/api/products', requireAdmin, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Hair Care';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const priceCents = Math.round(Number(req.body?.price_cents) || 0);
  const originalPriceCents = req.body?.original_price_cents ? Math.round(Number(req.body.original_price_cents)) : null;
  const stock = Math.max(0, Math.round(Number(req.body?.stock) || 20));
  const badge = typeof req.body?.badge === 'string' && req.body.badge.trim() ? req.body.badge.trim() : null;
  const featured = Boolean(req.body?.featured);
  const imageUrl = typeof req.body?.image_url === 'string' && req.body.image_url.trim()
    ? req.body.image_url.trim()
    : '/images/img-03.jpeg';

  if (!name || priceCents <= 0) {
    return res.status(400).json({ error: 'Product name and valid price are required.' });
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4);

  if (!isDatabaseConfigured()) {
    const item = {
      id: Date.now(),
      slug,
      name,
      category,
      description,
      price_cents: priceCents,
      original_price_cents: originalPriceCents,
      stock,
      badge,
      featured,
      image_url: imageUrl,
    };
    memoryStore.products.unshift(item);
    return res.status(201).json({ source: 'demo', data: item });
  }

  try {
    const [row] = await sql`
      INSERT INTO products (slug, name, category, description, price_cents, original_price_cents, stock, badge, featured, image_url)
      VALUES (${slug}, ${name}, ${category}, ${description}, ${priceCents}, ${originalPriceCents}, ${stock}, ${badge}, ${featured}, ${imageUrl})
      RETURNING id, slug, name, category, description, price_cents, original_price_cents, stock, badge, featured, image_url
    `;
    res.status(201).json({ source: 'neon', data: row });
  } catch (err) {
    console.error('POST /api/products error:', err);
    res.status(500).json({ error: 'Failed to create product.' });
  }
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid product ID.' });

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Hair Care';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const priceCents = Math.round(Number(req.body?.price_cents) || 0);
  const originalPriceCents = req.body?.original_price_cents ? Math.round(Number(req.body.original_price_cents)) : null;
  const stock = Math.max(0, Math.round(Number(req.body?.stock) || 0));
  const badge = typeof req.body?.badge === 'string' && req.body.badge.trim() ? req.body.badge.trim() : null;
  const featured = Boolean(req.body?.featured);
  const imageUrl = typeof req.body?.image_url === 'string' && req.body.image_url.trim()
    ? req.body.image_url.trim()
    : '/images/img-03.jpeg';

  if (!name || priceCents <= 0) {
    return res.status(400).json({ error: 'Product name and valid price are required.' });
  }

  if (!isDatabaseConfigured()) {
    const idx = memoryStore.products.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
    memoryStore.products[idx] = {
      ...memoryStore.products[idx],
      name,
      category,
      description,
      price_cents: priceCents,
      original_price_cents: originalPriceCents,
      stock,
      badge,
      featured,
      image_url: imageUrl,
    };
    return res.json({ source: 'demo', data: memoryStore.products[idx] });
  }

  try {
    const [row] = await sql`
      UPDATE products
      SET name = ${name},
          category = ${category},
          description = ${description},
          price_cents = ${priceCents},
          original_price_cents = ${originalPriceCents},
          stock = ${stock},
          badge = ${badge},
          featured = ${featured},
          image_url = ${imageUrl}
      WHERE id = ${id}
      RETURNING id, slug, name, category, description, price_cents, original_price_cents, stock, badge, featured, image_url
    `;
    if (!row) return res.status(404).json({ error: 'Product not found.' });
    res.json({ source: 'neon', data: row });
  } catch (err) {
    console.error('PUT /api/products/:id error:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid product ID.' });

  if (!isDatabaseConfigured()) {
    memoryStore.products = memoryStore.products.filter((p) => p.id !== id);
    return res.json({ source: 'demo', deleted: true });
  }

  try {
    await sql`DELETE FROM products WHERE id = ${id}`;
    res.json({ source: 'neon', deleted: true });
  } catch (err) {
    console.error('DELETE /api/products error:', err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// ---------- Orders & Checkout ----------
app.post('/api/orders', async (req, res) => {
  const authUser = getAuthUser(req);
  const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
  const customerEmail = typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim().toLowerCase() : '';
  const shippingAddress = typeof req.body?.shippingAddress === 'string' ? req.body.shippingAddress.trim() : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
  const postalCode = typeof req.body?.postalCode === 'string' ? req.body.postalCode.trim() : '';
  const paymentMethod = req.body?.paymentMethod === 'cod' ? 'cod' : 'card';
  const promoCode = typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim().toUpperCase() : '';
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!customerName || !customerEmail || !shippingAddress || !city || !postalCode) {
    return res.status(400).json({ error: 'All shipping and contact fields are required.' });
  }
  if (!items.length) {
    return res.status(400).json({ error: 'Your shopping bag is empty.' });
  }

  const subtotalCents = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.price_cents) || 0) * Math.max(1, Number(item.quantity) || 1),
    0
  );
  const discountCents = promoCode === 'LUNESA20' ? Math.round(subtotalCents * 0.2) : 0;
  const shippingCents = subtotalCents - discountCents >= 10000 ? 0 : 1200;
  const totalCents = subtotalCents - discountCents + shippingCents;
  const orderNumber = 'LUN-' + Date.now().toString().slice(-6) + Math.floor(10 + Math.random() * 89);

  if (!isDatabaseConfigured()) {
    const order = {
      id: memoryStore.orders.length + 1,
      order_number: orderNumber,
      user_id: authUser?.id || null,
      customer_name: customerName,
      customer_email: customerEmail,
      shipping_address: shippingAddress,
      city,
      postal_code: postalCode,
      payment_method: paymentMethod,
      promo_code: promoCode || null,
      subtotal_cents: subtotalCents,
      discount_cents: discountCents,
      shipping_cents: shippingCents,
      total_cents: totalCents,
      status: 'pending',
      items,
      created_at: new Date().toISOString(),
    };
    memoryStore.orders.unshift(order);
    return res.status(201).json({ source: 'demo', data: order });
  }

  try {
    const [order] = await sql`
      INSERT INTO orders (
        order_number, user_id, customer_name, customer_email, shipping_address,
        city, postal_code, payment_method, promo_code, subtotal_cents,
        discount_cents, shipping_cents, total_cents, status
      )
      VALUES (
        ${orderNumber}, ${authUser?.id || null}, ${customerName}, ${customerEmail}, ${shippingAddress},
        ${city}, ${postalCode}, ${paymentMethod}, ${promoCode || null}, ${subtotalCents},
        ${discountCents}, ${shippingCents}, ${totalCents}, 'pending'
      )
      RETURNING *
    `;

    for (const item of items) {
      await sql`
        INSERT INTO order_items (order_id, product_slug, product_name, unit_price_cents, quantity, image_url)
        VALUES (
          ${order.id}, ${String(item.slug || '')}, ${String(item.name || 'Product')},
          ${Math.max(0, Number(item.price_cents) || 0)}, ${Math.max(1, Number(item.quantity) || 1)},
          ${String(item.image_url || '')}
        )
      `;
    }

    res.status(201).json({ source: 'neon', data: { ...order, items } });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    res.status(500).json({ error: 'Failed to place order.' });
  }
});

app.get('/api/orders/mine', requireAuth, async (req, res) => {
  if (!isDatabaseConfigured()) {
    const rows = memoryStore.orders.filter(
      (o) => o.user_id === req.user.id || o.customer_email === req.user.email
    );
    return res.json({ source: 'demo', data: rows });
  }
  try {
    const rows = await sql`
      SELECT * FROM orders
      WHERE user_id = ${req.user.id} OR customer_email = ${req.user.email}
      ORDER BY created_at DESC
    `;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/orders/mine error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

app.get('/api/orders', requireAdmin, async (_req, res) => {
  if (!isDatabaseConfigured()) {
    return res.json({ source: 'demo', data: memoryStore.orders });
  }
  try {
    const rows = await sql`SELECT * FROM orders ORDER BY created_at DESC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/orders error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

app.patch('/api/orders/:id/status', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const allowed = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refund_initiated', 'refunded'];
  const status = typeof req.body?.status === 'string' ? req.body.status : '';
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  if (!isDatabaseConfigured()) {
    const order = memoryStore.orders.find((o) => o.id === id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    order.status = status;
    return res.json({ source: 'demo', data: order });
  }

  try {
    const [row] = await sql`UPDATE orders SET status = ${status} WHERE id = ${id} RETURNING *`;
    if (!row) return res.status(404).json({ error: 'Order not found.' });
    res.json({ source: 'neon', data: row });
  } catch (err) {
    console.error('PATCH /api/orders/:id/status error:', err);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

app.delete('/api/orders/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid order ID.' });

  if (!isDatabaseConfigured()) {
    memoryStore.orders = memoryStore.orders.filter((o) => o.id !== id);
    return res.json({ source: 'demo', deleted: true });
  }

  try {
    await sql`DELETE FROM orders WHERE id = ${id}`;
    res.json({ source: 'neon', deleted: true });
  } catch (err) {
    console.error('DELETE /api/orders/:id error:', err);
    res.status(500).json({ error: 'Failed to delete order.' });
  }
});

// ---------- Customers & Subscribers (Admin) ----------
app.get('/api/customers', requireAdmin, async (_req, res) => {
  if (!isDatabaseConfigured()) {
    const data = memoryStore.users.map(({ password_hash: _ph, ...u }) => {
      const custOrders = memoryStore.orders.filter(
        (o) => o.user_id === u.id || o.customer_email === u.email
      );
      return {
        ...u,
        orders_count: custOrders.length,
        total_spend_cents: custOrders.reduce((s, o) => s + (o.total_cents || 0), 0),
      };
    });
    return res.json({ source: 'demo', data });
  }

  try {
    const rows = await sql`
      SELECT u.id, u.name, u.email, u.role, u.created_at,
             COUNT(o.id)::int AS orders_count,
             COALESCE(SUM(o.total_cents), 0)::int AS total_spend_cents
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/customers error:', err);
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

app.get('/api/subscribers', requireAdmin, async (_req, res) => {
  if (!isDatabaseConfigured()) {
    return res.json({
      source: 'demo',
      data: memoryStore.subscribers.map((email, idx) => ({
        id: idx + 1,
        email,
        created_at: new Date().toISOString(),
      })),
    });
  }
  try {
    const rows = await sql`SELECT id, email, created_at FROM newsletter_subscribers ORDER BY created_at DESC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/subscribers error:', err);
    res.status(500).json({ error: 'Failed to load subscribers.' });
  }
});

// ---------- Stylists / Pricing / Blog ----------
app.get('/api/stylists', async (_req, res) => {
  if (!isDatabaseConfigured()) return res.json({ source: 'fallback', data: [] });
  try {
    const rows = await sql`SELECT id, slug, name, role, bio, image_url FROM stylists ORDER BY id ASC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/stylists error:', err);
    res.status(500).json({ error: 'Failed to load stylists.' });
  }
});

app.get('/api/pricing', async (_req, res) => {
  if (!isDatabaseConfigured()) return res.json({ source: 'fallback', data: [] });
  try {
    const rows = await sql`SELECT id, slug, name, price_monthly_cents, description, features, is_featured FROM pricing_plans ORDER BY price_monthly_cents ASC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/pricing error:', err);
    res.status(500).json({ error: 'Failed to load pricing plans.' });
  }
});

app.get('/api/blog', async (_req, res) => {
  if (!isDatabaseConfigured()) return res.json({ source: 'fallback', data: [] });
  try {
    const rows = await sql`SELECT id, slug, title, excerpt, category, image_url, published_at FROM blog_posts ORDER BY published_at DESC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/blog error:', err);
    res.status(500).json({ error: 'Failed to load blog posts.' });
  }
});

// ---------- Newsletter ----------
app.post('/api/newsletter', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (!isDatabaseConfigured()) {
    if (!memoryStore.subscribers.includes(email)) memoryStore.subscribers.push(email);
    return res.status(201).json({
      source: 'demo',
      message: 'Thank you for subscribing to Lunesa updates.',
    });
  }

  try {
    await sql`
      INSERT INTO newsletter_subscribers (email)
      VALUES (${email})
      ON CONFLICT (email) DO NOTHING
    `;
    res.status(201).json({
      source: 'neon',
      message: 'Thank you for subscribing to Lunesa updates.',
    });
  } catch (err) {
    console.error('POST /api/newsletter error:', err);
    res.status(500).json({ error: 'Failed to save subscription.' });
  }
});

// ---------- Bookings ----------
app.post('/api/bookings', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const service = typeof req.body?.service === 'string' ? req.body.service.trim() : '';
  const preferredDate = typeof req.body?.preferredDate === 'string' && req.body.preferredDate.trim() ? req.body.preferredDate.trim() : null;
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

  if (!name || !email || !service) {
    return res.status(400).json({ error: 'Name, email, and service are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (!isDatabaseConfigured()) {
    const booking = {
      id: memoryStore.bookings.length + 1,
      name,
      email,
      service,
      preferred_date: preferredDate,
      notes,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    memoryStore.bookings.unshift(booking);
    return res.status(201).json({
      source: 'demo',
      message: 'Your appointment request has been received.',
      data: booking,
    });
  }

  try {
    const [row] = await sql`
      INSERT INTO bookings (name, email, service, preferred_date, notes)
      VALUES (${name}, ${email}, ${service}, ${preferredDate}, ${notes})
      RETURNING id, name, email, service, preferred_date, status, created_at
    `;
    res.status(201).json({
      source: 'neon',
      message: 'Your appointment request has been received. We will confirm shortly.',
      data: row,
    });
  } catch (err) {
    console.error('POST /api/bookings error:', err);
    res.status(500).json({ error: 'Failed to save booking request.' });
  }
});

app.get('/api/bookings', requireAdmin, async (_req, res) => {
  if (!isDatabaseConfigured()) {
    return res.json({ source: 'demo', data: memoryStore.bookings });
  }
  try {
    const rows = await sql`SELECT * FROM bookings ORDER BY created_at DESC`;
    res.json({ source: 'neon', data: rows });
  } catch (err) {
    console.error('GET /api/bookings error:', err);
    res.status(500).json({ error: 'Failed to load bookings.' });
  }
});

app.patch('/api/bookings/:id/status', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
  const status = typeof req.body?.status === 'string' ? req.body.status : '';
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status.' });
  }
  if (!isDatabaseConfigured()) {
    const b = memoryStore.bookings.find((x) => x.id === id);
    if (!b) return res.status(404).json({ error: 'Booking not found.' });
    b.status = status;
    return res.json({ source: 'demo', data: b });
  }
  try {
    const [row] = await sql`UPDATE bookings SET status = ${status} WHERE id = ${id} RETURNING *`;
    if (!row) return res.status(404).json({ error: 'Booking not found.' });
    res.json({ source: 'neon', data: row });
  } catch (err) {
    console.error('PATCH /api/bookings/:id/status error:', err);
    res.status(500).json({ error: 'Failed to update booking status.' });
  }
});

// ---------- Admin Overview (with Date Filter Support) ----------
app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  const range = String(req.query.range || '30 Days');
  const days =
    range === 'Today' ? 1 : range === '7 Days' ? 7 : range === '1 Year' ? 365 : 30;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

  if (!isDatabaseConfigured()) {
    const filteredOrders = memoryStore.orders.filter(
      (o) => new Date(o.created_at).getTime() >= cutoff
    );
    const revenueCents = filteredOrders.reduce((s, o) => s + (o.total_cents || 0), 0);
    const activeOrdersCount = filteredOrders.filter((o) =>
      ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)
    ).length;
    const pendingCount = filteredOrders.filter((o) => o.status === 'pending').length;
    return res.json({
      source: 'demo',
      stats: {
        revenue_cents: revenueCents,
        orders_count: filteredOrders.length,
        active_orders_count: activeOrdersCount,
        pending_count: pendingCount,
        customers_count: memoryStore.users.length,
        products_count: memoryStore.products.length,
        bookings_count: memoryStore.bookings.length,
        subscribers_count: memoryStore.subscribers.length,
      },
      orders: filteredOrders,
    });
  }

  try {
    const cutoffIso = new Date(cutoff).toISOString();
    const [rev] = await sql`
      SELECT COALESCE(SUM(total_cents), 0)::int AS revenue_cents,
             COUNT(*)::int AS orders_count,
             COUNT(*) FILTER (WHERE status IN ('pending','confirmed','processing','shipped'))::int AS active_orders_count,
             COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_count
      FROM orders
      WHERE created_at >= ${cutoffIso}
    `;
    const [prod] = await sql`SELECT COUNT(*)::int AS products_count FROM products`;
    const [cust] = await sql`SELECT COUNT(*)::int AS customers_count FROM users`;
    const [book] = await sql`SELECT COUNT(*)::int AS bookings_count FROM bookings`;
    const [sub] = await sql`SELECT COUNT(*)::int AS subscribers_count FROM newsletter_subscribers`;
    const recentOrders = await sql`SELECT * FROM orders WHERE created_at >= ${cutoffIso} ORDER BY created_at DESC LIMIT 25`;
    res.json({
      source: 'neon',
      stats: {
        revenue_cents: rev.revenue_cents,
        orders_count: rev.orders_count,
        active_orders_count: rev.active_orders_count,
        pending_count: rev.pending_count,
        customers_count: cust.customers_count,
        products_count: prod.products_count,
        bookings_count: book.bookings_count,
        subscribers_count: sub.subscribers_count,
      },
      orders: recentOrders,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

app.listen(PORT, () => {
  console.log(`Lunesa Express API running on http://localhost:${PORT}`);
  console.log(`Neon Postgres configured: ${isDatabaseConfigured()}`);
  if (!isDatabaseConfigured()) {
    console.log('Demo accounts active: admin@lunesa.com / Admin123!  |  user@lunesa.com / User123!');
  }
});
