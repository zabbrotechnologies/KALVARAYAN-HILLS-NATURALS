'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('Hair & Styling');
  const [preferredDate, setPreferredDate] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setMessage('');

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, service, preferredDate, notes }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setStatus('success');
        setMessage(data.message || 'Your appointment request has been received.');
        setName('');
        setEmail('');
        setPreferredDate('');
        setNotes('');
      } else {
        setStatus('error');
        setMessage(data.error || 'Could not submit your booking request.');
      }
    } catch {
      setStatus('error');
      setMessage('Unable to reach server. Make sure the Express API is running.');
    }
  };

  return (
    <div className="page-wrapper" style={{ minHeight: '100vh', background: 'var(--_color---background-color--bg-color-beige-1, #f3f2ea)' }}>
      <header className="navbar" style={{ padding: '1.5rem 5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" className="navbar-brand w-inline-block" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <img
            src="https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6ab01f008accdba58194a761_lunera-logo-mark-dark.svg"
            width={29}
            height={33}
            alt="Lunesa logo"
          />
          <div className="navbar-brand-text" style={{ color: '#181615' }}>Kalvarayan Hills Naturals</div>
        </Link>
        <Link href="/" className="secondary-button w-inline-block" style={{ textDecoration: 'none', padding: '0.75rem 1.5rem' }}>
          Back to home
        </Link>
      </header>

      <main className="container-main" style={{ maxWidth: '48rem', margin: '3rem auto 5rem', padding: '0 1.5rem' }}>
        <div className="section-eyebrow" style={{ marginBottom: '1rem' }}>
          <div className="section-eyebrow-dot" />
          <div className="caption-label">Order &amp; Contact</div>
        </div>
        <h1 className="heading-style-2" style={{ marginBottom: '1rem' }}>
          Order <span className="heading-accent">From the Hills</span>
        </h1>
        <p className="text-color-body" style={{ marginBottom: '2.5rem' }}>
          Product order, bulk order, or gift hamper — message us on WhatsApp or send an order enquiry below.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem', background: '#fff', padding: '2.25rem', borderRadius: '1.25rem', border: '1px solid #e9ecef' }}>
          <div>
            <label htmlFor="booking-name" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: '#181615' }}>
              Full name
            </label>
            <input
              id="booking-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Clara Fontaine"
              style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', fontSize: '1rem' }}
            />
          </div>

          <div>
            <label htmlFor="booking-email" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: '#181615' }}>
              Email address
            </label>
            <input
              id="booking-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="clara@example.com"
              style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', fontSize: '1rem' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
            <div>
              <label htmlFor="booking-service" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: '#181615' }}>
                Service
              </label>
              <select
                id="booking-service"
                value={service}
                onChange={(e) => setService(e.target.value)}
                style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', fontSize: '1rem', background: '#fff' }}
              >
                <option value="Daily Kitchen Combo">Daily Kitchen Combo</option>
                <option value="Premium Hill Combo">Premium Hill Combo</option>
                <option value="Honey Lovers Combo">Honey Lovers Combo</option>
                <option value="Groundnut Oil">Groundnut Oil</option>
                <option value="Honey Amla / Honey Jackfruit">Honey Amla / Honey Jackfruit</option>
                <option value="Rasam Podi / Kollu Podi">Rasam Podi / Kollu Podi</option>
                <option value="Black Rice / Red Rice">Black Rice / Red Rice</option>
                <option value="Gift Hamper / Bulk Order">Gift Hamper / Bulk Order</option>
              </select>
            </div>

            <div>
              <label htmlFor="booking-date" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: '#181615' }}>
                Preferred date
              </label>
              <input
                id="booking-date"
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', fontSize: '1rem' }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="booking-notes" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: '#181615' }}>
              Notes (optional)
            </label>
            <textarea
              id="booking-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tell us about your hair, skin or styling goals..."
              style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '0.5rem', border: '1px solid #d4d4d4', fontSize: '1rem', resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            disabled={status === 'submitting'}
            className="primary-button w-button"
            style={{ width: '100%', padding: '1rem', borderRadius: '100rem', border: 'none', cursor: 'pointer', fontSize: '1rem' }}
          >
            {status === 'submitting' ? 'Submitting…' : 'Request booking'}
          </button>

          {message && (
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                fontSize: '0.9rem',
                background: status === 'success' ? '#f3f2ea' : '#fff5f2',
                color: status === 'success' ? '#221b15' : '#9c4f35',
                border: `1px solid ${status === 'success' ? '#d6b885' : '#9c4f35'}`,
              }}
            >
              {message}
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
