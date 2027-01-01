import { useEffect, useState } from 'react';
import { WhatsappLogo, Trash, PaperPlaneTilt } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api.js';
import { formatINR } from '../../config/business.js';
import { SEO } from '../../components/SEO.jsx';
import { ChipScrollRow } from '../../components/ChipScrollRow.jsx';

const STATUSES = ['New', 'Contacted', 'In Progress', 'Completed'];

export function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [replyTexts, setReplyTexts] = useState({});
  const [sendingMsgId, setSendingMsgId] = useState('');

  async function loadEnquiries() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/enquiries?${params.toString()}`, { auth: true });
      setEnquiries(res.enquiries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEnquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function handleStatusChange(id, status, adminNotes) {
    setUpdatingId(id);
    try {
      const res = await apiRequest(`/enquiries/${id}/status`, {
        method: 'PATCH',
        body: { status, adminNotes },
        auth: true,
      });
      setEnquiries((prev) => prev.map((e) => (e._id === id ? res.enquiry : e)));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId('');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this enquiry record?')) return;
    try {
      await apiRequest(`/enquiries/${id}`, { method: 'DELETE', auth: true });
      setEnquiries((prev) => prev.filter((e) => e._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSendReply(e, enquiryId) {
    e.preventDefault();
    const text = (replyTexts[enquiryId] || '').trim();
    if (!text) return;

    setSendingMsgId(enquiryId);
    setError('');
    try {
      const res = await apiRequest(`/enquiries/${enquiryId}/messages`, {
        method: 'POST',
        body: { text },
        auth: true,
      });
      setEnquiries((prev) => prev.map((item) => (item._id === enquiryId ? res.enquiry : item)));
      setReplyTexts((prev) => ({ ...prev, [enquiryId]: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingMsgId('');
    }
  }

  function customerWhatsAppLink(enq) {
    const digits = (enq.phone || '').replace(/\D/g, '');
    const number = digits.length === 10 ? `91${digits}` : digits;
    const text = `Vanakkam ${enq.customerName}, thank you for your ${
      enq.serviceName || 'order'
    } enquiry with SR Stitch Works Coimbatore.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="space-y-6">
      <SEO title="Manage Enquiries" noIndex />
      <div>
        <h1 className="font-display text-4xl text-wine">Customer Enquiries</h1>
        <p className="text-sm text-muted mt-1">
          Track custom tailoring requests and product orders, update status, and reply on WhatsApp.
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 rounded-md bg-white p-4 border border-gold/30">
        <div className="min-w-0 flex-1">
          <ChipScrollRow activeKey={statusFilter} role="group" aria-label="Filter enquiries by status">
            {['all', ...STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className="chip text-sm font-medium"
              >
                {st === 'all' ? 'All Statuses' : st}
              </button>
            ))}
          </ChipScrollRow>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadEnquiries();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            className="input !min-h-10 text-sm w-56"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone..."
          />
          <button type="submit" className="btn btn-outline !min-h-10 !px-4 text-xs">
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-md bg-white p-4 border border-wine/30 text-wine-dark text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-md bg-white border border-gold/25" />
          ))}
        </div>
      ) : enquiries.length === 0 ? (
        <div className="rounded-md bg-white p-8 text-center border border-gold/30">
          <p className="text-muted">No enquiries found for this filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => (
            <article key={enq._id} className="rounded-md bg-white p-5 border border-gold/30 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl text-wine">{enq.customerName}</h2>
                    <span className="tag text-xs py-0.5 px-2.5">{enq.type}</span>
                    <span className="text-xs text-muted">
                      {new Date(enq.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-ink mt-0.5">{enq.phone}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-wine text-lg mr-2">
                    Est. {formatINR(enq.estimatedTotal)}
                  </span>
                  <select
                    aria-label={`Status for ${enq.customerName}`}
                    className="input !min-h-10 !w-auto text-sm font-medium"
                    value={enq.status}
                    disabled={updatingId === enq._id}
                    onChange={(e) => handleStatusChange(enq._id, e.target.value, enq.adminNotes)}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <a
                    href={customerWhatsAppLink(enq)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-whatsapp !min-h-10 !px-4 text-xs"
                  >
                    <WhatsappLogo size={16} weight="fill" />
                    <span>Reply</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDelete(enq._id)}
                    aria-label="Delete enquiry"
                    className="size-10 grid place-items-center rounded-full border border-wine/30 text-wine-dark hover:bg-blush"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3 text-sm bg-cream/70 rounded p-3">
                <div>
                  <span className="text-xs text-muted block">Service / Items</span>
                  <span className="font-medium">
                    {enq.serviceName || `${enq.items?.length || 0} item(s)`} (Qty: {enq.quantity || 1})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Sizing Mode</span>
                  <span>
                    {enq.measurementMode === 'sample'
                      ? 'Customer will give sample garment'
                      : enq.measurements || 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Needed By</span>
                  <span>
                    {enq.neededByDate
                      ? new Date(enq.neededByDate).toLocaleDateString('en-IN')
                      : 'Flexible'}
                  </span>
                </div>
              </div>

              {enq.notes && (
                <p className="text-sm text-ink">
                  <span className="text-muted font-medium">Customer notes: </span>
                  {enq.notes}
                </p>
              )}

              {Array.isArray(enq.items) && enq.items.length > 0 && (
                <ul className="text-sm space-y-1 border-t border-gold/20 pt-2">
                  {enq.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span>
                        {item.title} ({item.productCode}) × {item.quantity}
                        {item.stitchingAdded ? ` + Stitching (${item.stitchingStyle})` : ''}
                      </span>
                      <span className="font-medium text-wine">{formatINR(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Messages Thread & Admin Reply */}
              <div className="border-t border-gold/25 pt-3 space-y-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted block">
                  Customer Messages ({enq.messages?.length || 0})
                </span>
                {enq.messages?.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {enq.messages.map((msg, idx) => (
                      <div
                        key={msg._id || idx}
                        className={`rounded p-2.5 text-sm ${
                          msg.sender === 'admin'
                            ? 'bg-blush/50 border border-wine/20'
                            : 'bg-cream border border-gold/25'
                        }`}
                      >
                        <div className="flex justify-between text-xs text-muted">
                          <strong className={msg.sender === 'admin' ? 'text-wine' : 'text-ink'}>
                            {msg.sender === 'admin' ? 'SR Stitch Works (You)' : msg.senderName || enq.customerName}
                          </strong>
                          <span>{new Date(msg.createdAt).toLocaleString('en-IN')}</span>
                        </div>
                        <p className="mt-0.5">{msg.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => handleSendReply(e, enq._id)} className="flex gap-2">
                  <input
                    type="text"
                    className="input !min-h-10 text-sm flex-1"
                    value={replyTexts[enq._id] || ''}
                    onChange={(e) =>
                      setReplyTexts((prev) => ({ ...prev, [enq._id]: e.target.value }))
                    }
                    placeholder="Send a reply to customer's stored enquiry..."
                  />
                  <button
                    type="submit"
                    disabled={sendingMsgId === enq._id}
                    className="btn btn-primary !min-h-10 !px-4 text-xs shrink-0"
                  >
                    <PaperPlaneTilt size={15} />
                    <span>{sendingMsgId === enq._id ? 'Sending...' : 'Reply'}</span>
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
