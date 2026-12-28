import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SignIn, UserPlus } from '@phosphor-icons/react';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { assetUrl } from '../config/cloudinaryAssets.js';
import { SEO } from '../components/SEO.jsx';

export function CustomerAuthPage() {
  const { customer, loading: customerLoading, login: customerLogin, register } = useCustomerAuth();
  const { admin, loading: adminLoading, login: adminLogin, logout: adminLogout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!customerLoading && customer) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const trimmedEmail = email.trim();

    try {
      if (mode === 'register') {
        await register({
          name: name.trim(),
          email: trimmedEmail,
          phone: phone.trim(),
          password,
        });
        navigate(redirectTo, { replace: true });
        return;
      }

      // Sign In: try customer login first; if 401, seamlessly allow admin login -> /admin
      try {
        await customerLogin(trimmedEmail, password);
        navigate(redirectTo, { replace: true });
      } catch (custErr) {
        if (custErr.status === 401) {
          try {
            await adminLogin(trimmedEmail, password);
            navigate('/admin', { replace: true });
            return;
          } catch {
            throw custErr;
          }
        }
        throw custErr;
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-[calc(100svh-5rem)] flex items-center justify-center px-4 py-10 md:py-14 overflow-hidden bg-wine-dark">
      <SEO
        title={mode === 'register' ? 'Create Account | SR Stitch' : 'Sign In | SR Stitch Works'}
        description="Sign in or create an account at SR Stitch Works to view recently added boutique products, store enquiries, and message our studio."
        noIndex
      />

      {/* Boutique photography backdrop */}
      <img
        src={assetUrl('/images/hero-boutique.jpg')}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-wine-dark/90 via-wine/75 to-ink/85 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-lg stitch-frame rounded-md bg-cream/95 p-6 md:p-9 space-y-6 shadow-2xl">
        <div className="space-y-2">
          <h1 className="!text-3xl md:!text-4xl">
            {mode === 'register' ? 'Create Account' : 'Sign In'}
          </h1>
          <p className="text-sm text-muted">
            Sign in to see recently added boutique products, store your tailoring or cart
            enquiries, and message SR Stitch Works.
          </p>
        </div>

        {!adminLoading && admin && (
          <div className="rounded-md bg-white border border-gold/40 p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <p className="font-semibold text-wine">Signed in as Admin ({admin.email})</p>
              <p className="text-xs text-muted">Continue to the boutique management panel.</p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/admin" className="btn btn-primary !min-h-9 !px-4 text-xs">
                Open Admin
              </Link>
              <button
                type="button"
                onClick={adminLogout}
                className="btn btn-outline !min-h-9 !px-3 text-xs"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        <div className="chip-row !pb-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-pressed={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`chip text-sm font-medium ${mode === 'login' ? '' : 'bg-white'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-pressed={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`chip text-sm font-medium ${mode === 'register' ? '' : 'bg-white'}`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-md bg-blush/90 border border-wine/30 p-3.5 text-sm text-wine-dark">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <label className="field">
                <span>Full Name *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Lakshmi Priya"
                />
              </label>

              <label className="field">
                <span>Phone / WhatsApp Number *</span>
                <input
                  type="tel"
                  required
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Email Address *</span>
            <input
              type="email"
              required
              autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label className="field">
            <span>Password *</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </label>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            {mode === 'register' ? <UserPlus size={18} /> : <SignIn size={18} />}
            <span>
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                ? 'Create Account'
                : 'Sign In'}
            </span>
          </button>

          <p className="text-xs text-muted text-center">
            By continuing, you agree to our{' '}
            <Link to="/terms" className="text-wine font-medium underline underline-offset-2">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-wine font-medium underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
        </form>

        <div className="pt-3 border-t border-gold/25 flex justify-between items-center text-xs text-muted">
          <span>Prefer WhatsApp only? You can still shop as a guest.</span>
          <Link to="/shop" className="text-wine font-medium hover:underline">
            Browse Shop
          </Link>
        </div>
      </div>
    </div>
  );
}
