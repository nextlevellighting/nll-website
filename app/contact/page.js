'use client';

import { useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', vehicle: '', message: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setStatus('sending');
    setError('');
    if (!isSupabaseConfigured) {
      setStatus('error');
      setError('The quote form is not connected yet. Please try again soon.');
      return;
    }
    const { error } = await getSupabase().from('quotes').insert([form]);
    if (error) {
      setStatus('error');
      setError('Something went wrong sending your request. Please try again.');
      return;
    }
    setStatus('sent');
    setForm({ name: '', email: '', phone: '', vehicle: '', message: '' });
  }

  return (
    <>
      <section className="page-header">
        <div className="container">
          <h1>Get a Quote</h1>
          <p>Tell us about your rig and what you&apos;re after. We&apos;ll get back to you fast.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {status === 'sent' ? (
            <div className="alert alert-success">
              Thanks! Your request was sent — we&apos;ll be in touch soon.
            </div>
          ) : (
            <form className="form" onSubmit={submit}>
              <div className="form-row">
                <label>
                  Name *
                  <input required value={form.name} onChange={update('name')} />
                </label>
                <label>
                  Email *
                  <input required type="email" value={form.email} onChange={update('email')} />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Phone
                  <input type="tel" value={form.phone} onChange={update('phone')} />
                </label>
                <label>
                  Vehicle (year / make / model)
                  <input value={form.vehicle} onChange={update('vehicle')} />
                </label>
              </div>
              <label>
                What do you need? *
                <textarea required value={form.message} onChange={update('message')} />
              </label>
              {status === 'error' && <div className="alert alert-error">{error}</div>}
              <div>
                <button className="btn btn-primary" disabled={status === 'sending'}>
                  {status === 'sending' ? 'Sending…' : 'Send request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
