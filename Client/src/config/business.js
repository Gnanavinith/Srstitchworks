export const BUSINESS_CONFIG = {
  shopName: 'SR Stitch Works',
  tagline: 'Women’s Boutique & Custom Tailoring',
  city: 'Coimbatore, Tamil Nadu, India',
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '919514721664',
  whatsappDisplay: import.meta.env.VITE_WHATSAPP_DISPLAY || '+91 95147 21664',
  mapsUrl: import.meta.env.VITE_MAPS_URL || 'https://maps.app.goo.gl/ovrNU8TDhHYJjx8FA',
  hoursPlaceholder: [
    { days: 'Monday – Saturday', time: '10:00 AM – 8:30 PM (Sample hours — update as needed)' },
    { days: 'Sunday', time: 'By prior WhatsApp appointment' },
  ],
  referenceImageNote:
    'Note: Reference photos cannot be attached via a WhatsApp link. Once the chat opens, please attach your design or sample photos directly in WhatsApp.',
};

export function buildWhatsAppUrl(message = '') {
  const base = `https://wa.me/${BUSINESS_CONFIG.whatsappNumber}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function getDiscountInfo(price, originalPrice) {
  const sell = Number(price || 0);
  const orig = Number(originalPrice || 0);
  if (orig > sell && orig > 0) {
    const savings = orig - sell;
    const percent = Math.round((savings / orig) * 100);
    return { hasDiscount: true, originalPrice: orig, savings, percent };
  }
  return { hasDiscount: false, originalPrice: orig, savings: 0, percent: 0 };
}
