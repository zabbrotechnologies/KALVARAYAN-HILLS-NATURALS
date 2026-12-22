'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

function SignInInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, login, register } = useAuth();

  const initialRole = searchParams.get('role') === 'admin' ? 'admin' : 'user';
  const [role, setRole] = useState<'user' | 'admin'>(initialRole);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace(user.role === 'admin' ? '/admin' : '/account');
    }
  }, [user, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (role === 'user' && mode === 'signup') {
        const created = await register(name, email, password);
        router.push(created.role === 'admin' ? '/admin' : '/account');
      } else {
        const signedIn = await login(email, password, role);
        router.push(signedIn.role === 'admin' ? '/admin' : '/account');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (targetRole: 'user' | 'admin') => {
    setRole(targetRole);
    setMode('signin');
    setError('');
    if (targetRole === 'admin') {
      setEmail('admin@lunesa.com');
      setPassword('Admin123!');
    } else {
      setEmail('user@lunesa.com');
      setPassword('User123!');
    }
  };

  return (
    <div
      className="page-wrapper"
      style={{
        minHeight: '100vh',
        background: 'var(--_color---background-color--bg-color-beige-1, #f3f2ea)',
        display: 'flex',
        flexDirection: 'column',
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
        <Link
          href="/"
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
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link
            href="/products"
            className="secondary-button w-inline-block"
            style={{ textDecoration: 'none', padding: '0.7rem 1.4rem' }}
          >
            Products
          </Link>
          <Link
            href="/"
            className="secondary-button w-inline-block"
            style={{ textDecoration: 'none', padding: '0.7rem 1.4rem' }}
          >
            Home
          </Link>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          display: 'grid',
          placeItems: 'center',
          padding: '2rem 1.5rem 4rem',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            background: '#ffffff',
            borderRadius: '1.5rem',
            border: '1px solid #d8d6c5',
            padding: '2.5rem 2.25rem',
            boxShadow: '0 24px 60px rgba(15, 13, 11, 0.08)',
          }}
        >
          <div className="section-eyebrow" style={{ marginBottom: '0.75rem' }}>
            <div className="section-eyebrow-dot" />
            <div className="caption-label">
              {role === 'admin' ? 'Admin Portal' : 'Member Access'}
            </div>
          </div>

          <h1 className="heading-style-3" style={{ marginBottom: '0.5rem' }}>
            {role === 'admin'
              ? 'Admin Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : 'Welcome Back'}
          </h1>
          <p className="text-color-body" style={{ marginBottom: '1.75rem', fontSize: '0.95rem' }}>
            {role === 'admin'
              ? 'Manage products, orders, and studio bookings.'
              : mode === 'signup'
              ? 'Join Lunesa to track orders and book faster.'
              : 'Sign in to view your orders and manage your beauty rituals.'}
          </p>

          {/* Role Toggle: Customer vs Admin */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              background: '#f3f2ea',
              padding: '0.3rem',
              borderRadius: '100rem',
              marginBottom: '1.5rem',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setRole('user');
                setError('');
              }}
              style={{
                border: 'none',
                borderRadius: '100rem',
                padding: '0.6rem 1rem',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '0.9rem',
                background: role === 'user' ? '#181615' : 'transparent',
                color: role === 'user' ? '#ffffff' : '#505050',
                transition: 'all 180ms ease',
              }}
            >
              User
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('admin');
                setMode('signin');
                setError('');
              }}
              style={{
                border: 'none',
                borderRadius: '100rem',
                padding: '0.6rem 1rem',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '0.9rem',
                background: role === 'admin' ? '#181615' : 'transparent',
                color: role === 'admin' ? '#ffffff' : '#505050',
                transition: 'all 180ms ease',
              }}
            >
              Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
            {role === 'user' && mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#181615' }}
                >
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Clara Fontaine"
                  style={{
                    width: '100%',
                    padding: '0.8rem 1rem',
                    borderRadius: '0.6rem',
                    border: '1px solid #d4d4d4',
                    fontSize: '0.95rem',
                  }}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#181615' }}
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'admin' ? 'admin@lunesa.com' : 'you@example.com'}
                style={{
                  width: '100%',
                  padding: '0.8rem 1rem',
                  borderRadius: '0.6rem',
                  border: '1px solid #d4d4d4',
                  fontSize: '0.95rem',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#181615' }}
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '0.8rem 1rem',
                  borderRadius: '0.6rem',
                  border: '1px solid #d4d4d4',
                  fontSize: '0.95rem',
                }}
              />
            </div>

            {error && (
              <div
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '0.5rem',
                  background: '#fff5f2',
                  border: '1px solid #9c4f35',
                  color: '#9c4f35',
                  fontSize: '0.85rem',
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="primary-button w-button"
              style={{
                width: '100%',
                padding: '0.9rem',
                borderRadius: '100rem',
                border: 'none',
                cursor: 'pointer',
                marginTop: '0.25rem',
                fontSize: '0.95rem',
              }}
            >
              {submitting
                ? 'Please wait…'
                : role === 'admin'
                ? 'Sign in as Admin'
                : mode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          {role === 'user' && (
            <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.88rem', color: '#505050' }}>
              {mode === 'signin' ? (
                <>
                  New to Lunesa?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#9c4f35',
                      fontWeight: 500,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#9c4f35',
                      fontWeight: 500,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          )}

          {/* Quick Demo Credentials */}
          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid #ebeadc',
              fontSize: '0.8rem',
              color: '#505050',
            }}
          >
            <div style={{ marginBottom: '0.5rem', fontWeight: 500, color: '#181615' }}>
              Quick demo sign-in (in-memory mode):
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => fillDemo('user')}
                style={{
                  flex: 1,
                  padding: '0.45rem 0.7rem',
                  borderRadius: '100rem',
                  border: '1px solid #d8d6c5',
                  background: '#f3f2ea',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                }}
              >
                Fill User Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                style={{
                  flex: 1,
                  padding: '0.45rem 0.7rem',
                  borderRadius: '100rem',
                  border: '1px solid #d6b885',
                  background: '#fffaf0',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                }}
              >
                Fill Admin Demo
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#f3f2ea' }} />}>
      <SignInInner />
    </Suspense>
  );
}
