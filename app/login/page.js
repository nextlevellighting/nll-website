'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

// Where to go after signing in, e.g. /login?next=/cart. Only same-site paths.
function nextPath() {
  if (typeof window === 'undefined') return '/account';
  const next = new URLSearchParams(window.location.search).get('next') || '';
  return next.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

export default function LoginPage() {
  const { user, isAdmin, ready } = useAuth();
  const [mode, setMode] = useState('signin'); // signin | signup | forgot
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('mode') === 'signup') setMode('signup');
  }, []);

  // Already signed in: go where they were headed (admins land on /admin)
  useEffect(() => {
    if (!ready || !user) return;
    const next = nextPath();
    window.location.replace(isAdmin && next === '/account' ? '/admin' : next);
  }, [ready, user, isAdmin]);

  function switchMode(m) {
    setMode(m);
    setError('');
    setNotice('');
  }

  async function submit(e) {
    e.preventDefault();
    if (!isSupabaseConfigured) return;
    setBusy(true);
    setError('');
    setNotice('');
    const supabase = getSupabase();
    const origin = window.location.origin;

    if (mode === 'signin') {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) setError(err.message === 'Invalid login credentials' ? 'Wrong email or password.' : err.message);
    } else if (mode === 'signup') {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: `${origin}/login?next=${encodeURIComponent(nextPath())}`,
        },
      });
      if (err) {
        setError(err.message);
      } else if (!data.session) {
        setNotice(`Almost done! We sent a link to ${email}. Click it to confirm your email, then you're signed in.`);
      }
    } else {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/account/reset`,
      });
      if (err) setError(err.message);
      else setNotice(`If ${email} has an account, we sent a link to reset the password.`);
    }
    setBusy(false);
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in';

  return (
    <section className="section">
      <div className="container">
        <div className="auth-card">
          {mode !== 'forgot' && (
            <div className="auth-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={() => switchMode('signin')}>
                Sign in
              </button>
              <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>
                Create account
              </button>
            </div>
          )}
          <h1 style={{ fontSize: '1.8rem' }}>{title}</h1>
          {mode === 'signup' && (
            <p className="muted small">Track your orders, see shipping updates and get special deals.</p>
          )}

          {notice ? (
            <div className="alert alert-success">{notice}</div>
          ) : (
            <form className="form" onSubmit={submit} style={{ maxWidth: 'none' }}>
              {mode === 'signup' && (
                <label>
                  Full name
                  <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <label>
                Email
                <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              {mode !== 'forgot' && (
                <label>
                  Password
                  <input
                    required
                    type="password"
                    minLength={mode === 'signup' ? 8 : undefined}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  {mode === 'signup' && <span className="muted small" style={{ fontWeight: 500 }}>At least 8 characters</span>}
                </label>
              )}
              {error && <div className="alert alert-error">{error}</div>}
              <button className="btn btn-primary" disabled={busy || !isSupabaseConfigured}>
                {busy ? 'One moment…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
              </button>
            </form>
          )}

          <p className="small" style={{ marginTop: 18, marginBottom: 0 }}>
            {mode === 'signin' && (
              <button type="button" className="link-btn" onClick={() => switchMode('forgot')}>
                Forgot your password?
              </button>
            )}
            {mode === 'forgot' && (
              <button type="button" className="link-btn" onClick={() => switchMode('signin')}>
                ← Back to sign in
              </button>
            )}
          </p>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Just want to order? You can <Link href="/cart" style={{ color: 'var(--accent-dark)' }}>check out as a guest</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
