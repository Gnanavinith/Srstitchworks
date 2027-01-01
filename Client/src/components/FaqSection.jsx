import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CaretDown } from '@phosphor-icons/react';

export const HOME_FAQS = [
  {
    question: 'Where is SR Stitch Works located, and can customers outside Coimbatore enquire?',
    answer:
      'SR Stitch Works is a women’s clothing and tailoring shop located in Coimbatore, Tamil Nadu (கோயம்புத்தூர் சேலை கடை). Alongside walk-in customers in Coimbatore, we welcome WhatsApp enquiries from Salem, Tiruppur, and Sathyamangalam (Sathy) for sarees, chudithar material, blouse material, and nighties.',
  },
  {
    question: 'Do you offer designer blouse stitching and chudithar stitching in Coimbatore?',
    answer:
      'Yes. As a ladies tailor in Coimbatore, we stitch plain and lining blouses, pattern blouses, bridal designer blouses (பிளவுஸ் தையல்), and custom chudithars (சுடிதார் துணி). You can order unstitched material with stitching added or enquire directly on our Tailoring page.',
  },
  {
    question: 'Do you stock frog-model and 3XL, 4XL, 5XL plus-size nighties?',
    answer:
      'Yes. We carry breathable cotton frog-model nighties as well as comfortable 3XL, 4XL, and 5XL nighties (பெரிய அளவு நைட்டி). Customers from Coimbatore, Tiruppur, Salem, and Sathyamangalam can check available prints and sizes on WhatsApp.',
  },
  {
    question: 'Can I give a sample garment instead of typing measurements?',
    answer:
      'Yes. Both our product stitching add-on and our Tailoring enquiry form let you choose “I will give a sample” if you prefer matching the fit of a favourite chudithar or blouse.',
  },
  {
    question: 'Do you handle pattu pavadai stitching and school uniform stitching enquiries?',
    answer:
      'Yes. You can submit enquiries on the Tailoring page for girls’ pattu pavadai sets and school uniform stitching (including enquiries from Tiruppur and surrounding towns), with needed-by dates and design notes.',
  },
  {
    question: 'How do I confirm my order without online payment?',
    answer:
      'Add your items to the cart and click “Order on WhatsApp” to send your product codes, sizes, colours, and stitching preferences to +91 95147 21664. Stock availability, final stitching rate, and shop collection details are confirmed directly in chat.',
  },
];

export const TAILORING_FAQS = [
  HOME_FAQS[1],
  HOME_FAQS[3],
  HOME_FAQS[4],
  HOME_FAQS[5],
];

export function FaqSection({
  faqs = HOME_FAQS,
  title = 'Frequently Asked Questions',
  subtitle = 'Quick answers about Coimbatore boutique tailoring, sizes up to 5XL, and WhatsApp enquiries.',
}) {
  const [openIndex, setOpenIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  return (
    <section id="faq" className="section">
      <div className="container-x space-y-8">
        <div className="max-w-2xl">
          <h2>{title}</h2>
          <p className="text-muted mt-2">{subtitle}</p>
        </div>

        <div className="grid gap-3">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <motion.div
                key={item.question}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-md bg-white border border-gold/30 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-cream/60 transition-colors"
                >
                  <span className="font-display text-xl md:text-2xl font-semibold text-wine leading-snug">
                    {item.question}
                  </span>
                  <CaretDown
                    size={18}
                    className={`shrink-0 text-wine transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-5 text-sm md:text-base text-muted leading-relaxed border-t border-gold/20 pt-3 !max-w-none">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
