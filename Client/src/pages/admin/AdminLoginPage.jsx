import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LockKey } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { SEO } from '../../components/SEO.jsx';

export function AdminLoginPage() {
  const { admin, loading, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && admin) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-12">
      <SEO title="Admin Sign In | SR Stitch" description="Protected admin login for SR Stitch Works." noIndex />
      <div className="w-full max-w-md stitch-frame rounded-md bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <img
            src="/sr-brand-kit/favicon.svg"
            alt="SR Stitch Works"
            className="size-11 shrink-0 object-contain"
          />
          <div>
            <h1 className="font-display text-3xl text-wine leading-none">Boutique Admin</h1>
            <p className="text-sm text-muted mt-1">SR Stitch Works, Coimbatore</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-md border border-wine/30 bg-blush/60 px-4 py-3 text-sm text-wine-dark">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="field">
            <span>Admin Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="srstitchworks@gmail.com"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
            />
          </label>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full mt-2">
            <LockKey size={18} />
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gold/30 flex justify-between items-center text-xs text-muted">
          <span>Seeded admin access only</span>
          <Link to="/" className="text-wine hover:underline">
            Back to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
