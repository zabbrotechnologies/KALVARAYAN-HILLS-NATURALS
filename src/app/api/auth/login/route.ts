import crypto from 'crypto';
import { NextResponse } from 'next/server';

const AUTH_SECRET = process.env.AUTH_SECRET || 'lunesa-dev-secret-change-in-production';

interface DemoAccount {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'user' | 'admin';
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 1,
    name: process.env.ADMIN_NAME || 'Kalvarayan Admin',
    email: (process.env.ADMIN_EMAIL || 'admin@lunesa.com').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'Admin123!',
    role: 'admin',
  },
  {
    id: 2,
    name: 'Clara Fontaine',
    email: 'user@lunesa.com',
    password: 'User123!',
    role: 'user',
  },
];

function signToken(payload: { id: number; name: string; email: string; role: 'user' | 'admin' }) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export async function POST(req: Request) {
  let body: { email?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  // If an external API_SERVER_URL is explicitly configured (non-localhost), proxy to it first
  const apiBase = process.env.API_SERVER_URL;
  if (apiBase && !apiBase.includes('localhost') && !apiBase.includes('127.0.0.1')) {
    try {
      const upstream = await fetch(`${apiBase.replace(/\/$/, '')}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await upstream.json().catch(() => ({}));
      if (upstream.ok || upstream.status === 401 || upstream.status === 403) {
        return NextResponse.json(data, { status: upstream.status });
      }
    } catch {
      // Fall through to built-in demo auth when upstream is unreachable
    }
  }

  const matched = DEMO_ACCOUNTS.find((u) => u.email === email);
  if (!matched || matched.password !== password) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const publicUser = {
    id: matched.id,
    name: matched.name,
    email: matched.email,
    role: matched.role,
  };
  const token = signToken(publicUser);

  return NextResponse.json({ source: 'demo', token, user: publicUser });
}
