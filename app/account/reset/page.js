'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getSupabase } from '@/lib/supabase';

// Customers land here from the "reset your password" email
export default function ResetPasswordPage() {
  const { user, ready } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await getSupabase().auth.updateUser({ password });
    setBusy(false);
    if (err) setError(err.message);
    else setDone(true);
  }

  return (
    <section className="section">
      <div className="container">
        <div className="auth-card">
          <h1 style={{ fontSize: '1.8rem' }}>Choose a new password</h1>
          {!ready ? (
            <p className="muted">Loading…</p>
          ) : done ? (
            <>
              <div className="alert alert-success">Your password was changed.</div>
              <p style={{ marginTop: 16 }}>
                <Link href="/account" className="btn btn-primary">Go to my account</Link>
              </p>
            </>
          ) : !user ? (
            <p>
              This reset link has expired. <Link href="/login" style={{ color: 'var(--accent-dark)' }}>Request a new one</Link>.
            </p>
          ) : (
            <form className="form" onSubmit={submit} style={{ maxWidth: 'none' }}>
              <label>
                New password
                <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <span className="muted small" style={{ fontWeight: 500 }}>At least 8 characters</span>
              </label>
              {error && <div className="alert alert-error">{error}</div>}
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
