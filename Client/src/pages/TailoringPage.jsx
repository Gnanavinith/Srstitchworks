import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Scissors, WhatsappLogo, CheckCircle } from '@phosphor-icons/react';
import { apiRequest } from '../lib/api.js';
import { BUSINESS_CONFIG, buildWhatsAppUrl, formatINR } from '../config/business.js';
import { useCustomerAuth } from '../context/CustomerAuthContext.jsx';
import { ServiceGridSkeleton } from '../components/Skeletons.jsx';
import { FaqSection, TAILORING_FAQS } from '../components/FaqSection.jsx';
import { STATIC_PAGE_SEO } from '../config/seoConfig.js';
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from '../config/seoSchemas.js';
import { SEO } from '../components/SEO.jsx';

export function TailoringPage() {
  const [searchParams] = useSearchParams();
  const requestedSlug = searchParams.get('service') || '';
  const formRef = useRef(null);
  const { customer } = useCustomerAuth();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [quantity, setQuantity] = useState(1);
  const [measurementMode, setMeasurementMode] = useState('measurements');
  const [measurements, setMeasurements] = useState('');
  const [neededByDate, setNeededByDate] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [whatsAppLink, setWhatsAppLink] = useState('');

  useEffect(() => {
    apiRequest('/services')
      .then((res) => {
        const list = res.services || [];
        setServices(list);
        if (list.length > 0) {
          const matched = requestedSlug ? list.find((s) => s.slug === requestedSlug) : null;
          setSelectedServiceId((matched || list[0])._id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [requestedSlug]);

  const activeService = services.find((s) => s._id === selectedServiceId) || services[0] || null;
  const estimatedTotal = activeService ? Number(activeService.basePrice || 0) * Number(quantity || 1) : 0;

  function chooseService(svc) {
    setSelectedServiceId(svc._id);
    setSubmittedRecord(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!activeService) return;
    setError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/enquiries', {
        method: 'POST',
        auth: 'optional-customer',
        body: {
          type: 'tailoring',
          customerName: customerName.trim(),
          phone: phone.trim(),
          tailoringServiceId: activeService._id,
          quantity: Number(quantity || 1),
          measurementMode,
          measurements: measurementMode === 'measurements' ? measurements.trim() : '',
          neededByDate: neededByDate || '',
          notes: notes.trim(),
        },
      });

      const saved = res.enquiry;
      setSubmittedRecord(saved);

      const waMessage = [
        `Vanakkam ${BUSINESS_CONFIG.shopName}!`,
        `New Tailoring Enquiry (${saved.serviceName})`,
        `Name: ${saved.customerName}`,
        `Phone: ${saved.phone}`,
        `Quantity: ${saved.quantity}`,
        `Sizing: ${
          saved.measurementMode === 'sample'
            ? 'I will give a sample garment'
            : saved.measurements || 'Will share measurements'
        }`,
        saved.neededByDate
          ? `Needed By: ${new Date(saved.neededByDate).toLocaleDateString('en-IN')}`
          : '',
        saved.notes ? `Notes: ${saved.notes}` : '',
        `Estimated Base Stitching: ${formatINR(saved.estimatedTotal)}`,
        '',
        '(Reference photos cannot be attached via link — I will send my design photos right here in chat.)',
      ]
        .filter(Boolean)
        .join('\n');

      const waUrl = buildWhatsAppUrl(waMessage);
      setWhatsAppLink(waUrl);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message || 'Could not save enquiry. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-x section space-y-12">
      <SEO
        title={STATIC_PAGE_SEO.tailoring.title}
        description={STATIC_PAGE_SEO.tailoring.description}
        canonicalPath="/tailoring"
        jsonLd={[
          buildFaqJsonLd(TAILORING_FAQS),
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Tailoring', path: '/tailoring' },
          ]),
        ]}
      />

      <div className="max-w-2xl space-y-3">
        <h1>{STATIC_PAGE_SEO.tailoring.h1}</h1>
        <p className="text-muted">
          Choose a stitching service below to prefill your enquiry. Every request is saved to our
          studio queue and opens WhatsApp so we can confirm final measurements and fabric details.
        </p>
      </div>

      {/* Services Grid */}
      {loading ? (
        <ServiceGridSkeleton count={6} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => {
            const isSelected = activeService?._id === svc._id;
            return (
              <article
                key={svc._id}
                className={`service-card transition-shadow ${
                  isSelected ? 'ring-2 ring-wine shadow-md' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl text-wine">{svc.name}</h2>
                  <span className="font-semibold text-wine text-sm">
                    From {formatINR(svc.basePrice)}
                  </span>
                </div>
                <p className="text-sm text-muted flex-1">{svc.description}</p>
                {svc.priceNote && <p className="text-xs text-gold-ink font-medium">{svc.priceNote}</p>}
                {svc.sampleStyles?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {svc.sampleStyles.slice(0, 3).map((st) => (
                      <span key={st} className="tag text-xs py-0.5 px-2.5">
                        {st}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">{svc.estimatedDays}</span>
                  <button
                    type="button"
                    onClick={() => chooseService(svc)}
                    className={`btn !min-h-10 !px-4 text-xs ${
                      isSelected ? 'btn-primary' : 'btn-outline'
                    }`}
                  >
                    <Scissors size={15} />
                    <span>{isSelected ? 'Selected Below' : `Enquire: ${svc.name}`}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Enquiry Form */}
      <section
        ref={formRef}
        className="stitch-frame rounded-md bg-white p-6 md:p-10 grid gap-8 lg:grid-cols-[7fr_5fr] items-start"
      >
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-3xl md:text-4xl text-wine">
              {activeService ? `Enquire for ${activeService.name}` : 'Tailoring Enquiry Form'}
            </h2>
            <p className="text-sm text-muted mt-1">
              Save your tailoring request and continue in WhatsApp with all details prefilled.
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-md bg-blush/80 border border-wine/30 p-4 text-sm text-wine-dark">
              {error}
            </div>
          )}

          {submittedRecord && (
            <div role="status" className="rounded-md bg-cream border border-gold/50 p-5 space-y-3">
              <p className="font-semibold text-wine flex items-center gap-2">
                <CheckCircle size={20} weight="fill" />
                Enquiry saved! Reference Total: {formatINR(submittedRecord.estimatedTotal)}
              </p>
              <p className="text-sm text-muted">
                If WhatsApp did not open automatically, click below to send your details to{' '}
                {BUSINESS_CONFIG.whatsappDisplay}.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={whatsAppLink}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp !min-h-11 text-sm"
                >
                  <WhatsappLogo size={18} weight="fill" />
                  <span>Open WhatsApp Chat</span>
                </a>
                {customer ? (
                  <Link to="/account" className="btn btn-outline !min-h-11 text-sm">
                    Track Enquiry &amp; Messages
                  </Link>
                ) : (
                  <Link to="/login" className="btn btn-outline !min-h-11 text-sm">
                    Login to Track Enquiries
                  </Link>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <label className="field sm:col-span-2">
              <span>Tailoring Service *</span>
              <select
                required
                className="input"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
              >
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} (From {formatINR(svc.basePrice)})
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Your Name *</span>
              <input
                type="text"
                required
                minLength={2}
                className="input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Meenakshi S."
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

            <label className="field">
              <span>Quantity *</span>
              <input
                type="number"
                min={1}
                max={100}
                required
                className="input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Needed-by Date (optional)</span>
              <input
                type="date"
                className="input"
                value={neededByDate}
                onChange={(e) => setNeededByDate(e.target.value)}
              />
            </label>

            <div className="sm:col-span-2 space-y-2">
              <span className="text-sm font-medium block">Measurements or Sample *</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={measurementMode === 'measurements'}
                  onClick={() => setMeasurementMode('measurements')}
                  className="chip text-sm font-medium"
                >
                  Enter measurements
                </button>
                <button
                  type="button"
                  aria-pressed={measurementMode === 'sample'}
                  onClick={() => setMeasurementMode('sample')}
                  className="chip text-sm font-medium"
                >
                  I will give a sample
                </button>
              </div>
            </div>

            {measurementMode === 'measurements' && (
              <label className="field sm:col-span-2">
                <span>Measurements</span>
                <textarea
                  rows={3}
                  className="input"
                  value={measurements}
                  onChange={(e) => setMeasurements(e.target.value)}
                  placeholder="Share bust, waist, hip, shoulder, blouse/top length, sleeve length (or leave blank to measure in-store)"
                />
              </label>
            )}

            <label className="field sm:col-span-2">
              <span>Design Notes (neck pattern, lining, piping, school name, child age)</span>
              <textarea
                rows={3}
                className="input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Boat neck with potli buttons, cotton lining, or Pattu Pavadai for 6-year-old"
              />
            </label>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={submitting || !activeService}
                className="btn btn-whatsapp w-full sm:w-auto"
              >
                <WhatsappLogo size={20} weight="fill" />
                <span>{submitting ? 'Saving enquiry...' : 'Save & Enquire on WhatsApp'}</span>
              </button>
            </div>
          </form>
        </div>

        <aside className="rounded-md bg-cream p-6 border border-gold/30 space-y-4">
          <h3 className="font-display text-2xl text-wine">Estimate &amp; Photo Note</h3>
          {activeService && (
            <div className="space-y-2 text-sm border-b border-gold/25 pb-4">
              <div className="flex justify-between">
                <span className="text-muted">Service</span>
                <span className="font-medium text-ink">{activeService.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Base Rate</span>
                <span>{formatINR(activeService.basePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Quantity</span>
                <span>{quantity || 1}</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-semibold text-wine">
                <span>Estimated Base Total</span>
                <span>{formatINR(estimatedTotal)}</span>
              </div>
              <p className="text-xs text-muted">
                Final quote depends on lining, piping, embroidery, or pattern complexity and is
                confirmed in WhatsApp.
              </p>
            </div>
          )}

          <div className="space-y-2 text-xs text-muted">
            <p className="font-semibold text-ink">Have blouse or neck design photos?</p>
            <p>{BUSINESS_CONFIG.referenceImageNote}</p>
          </div>
        </aside>
      </section>

      <FaqSection
        faqs={TAILORING_FAQS}
        title="Tailoring &amp; Measurement Questions"
        subtitle="Details on sample garments, blouse patterns, school uniforms, and pattu pavadai stitching."
      />
    </div>
  );
}
