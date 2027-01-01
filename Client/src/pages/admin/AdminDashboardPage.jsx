import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/api.js';
import { formatINR } from '../../config/business.js';
import { SEO } from '../../components/SEO.jsx';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/enquiries/stats', { auth: true })
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-md bg-white border border-gold/25" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md bg-white p-6 border border-wine/30 text-wine-dark">
        {error}
      </div>
    );
  }

  const { stats, recentNewEnquiries = [] } = data || {};

  const cards = [
    { label: 'Total Products', value: stats?.productCount ?? 0, sub: `${stats?.activeProductCount ?? 0} active` },
    { label: 'New Enquiries', value: stats?.newEnquiries ?? 0, sub: 'Awaiting response' },
    { label: 'Total Enquiries', value: stats?.totalEnquiries ?? 0, sub: 'All statuses' },
    {
      label: 'Catalog Setup',
      value: `${stats?.categoryCount ?? 0} / ${stats?.serviceCount ?? 0}`,
      sub: 'Categories / Services',
    },
  ];

  return (
    <div className="space-y-8">
      <SEO title="Admin Dashboard" noIndex />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-wine">Dashboard</h1>
          <p className="text-sm text-muted mt-1">
            Overview of products, categories, tailoring services, and incoming enquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/products" className="btn btn-primary !min-h-10 !px-5 text-sm">
            Manage Products
          </Link>
          <Link to="/admin/enquiries" className="btn btn-outline !min-h-10 !px-5 text-sm">
            View Enquiries
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-md bg-white p-5 border border-gold/30">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">{card.label}</span>
            <p className="font-display text-4xl font-semibold text-wine mt-2">{card.value}</p>
            <span className="text-xs text-muted">{card.sub}</span>
          </div>
        ))}
      </div>

      <section className="rounded-md bg-white border border-gold/30 p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-2xl text-wine">Recent New Enquiries</h2>
          <Link to="/admin/enquiries" className="text-sm font-medium text-wine hover:underline">
            See all enquiries
          </Link>
        </div>

        {recentNewEnquiries.length === 0 ? (
          <p className="text-sm text-muted py-4">No new enquiries awaiting action right now.</p>
        ) : (
          <div className="divide-y divide-gold/20">
            {recentNewEnquiries.map((enq) => (
              <div key={enq._id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">
                    {enq.customerName} <span className="text-muted text-sm">· {enq.phone}</span>
                  </p>
                  <p className="text-sm text-muted">
                    {enq.serviceName || `${enq.items?.length || 0} item(s)`} · Qty {enq.quantity || 1}
                    {enq.neededByDate
                      ? ` · Needed by ${new Date(enq.neededByDate).toLocaleDateString('en-IN')}`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-wine">{formatINR(enq.estimatedTotal)}</span>
                  <span className="tag text-xs">{enq.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
