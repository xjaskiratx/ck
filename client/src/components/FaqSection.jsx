import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState } from 'react';
import { wholesaleFaqs } from '../data/seoPages';

const FAQS = [
  ...wholesaleFaqs.map(([question, answer], index) => ({ id: `wholesale-${index + 1}`, question, answer })),
  {
    id: 'faq-1',
    question: 'What are your Minimum Order Quantities (MOQ) for wholesale & private label?',
    answer:
      'Our baseline production MOQ starts at 500 units per style (across custom size gradations: S–3XL) for in-stock combed cotton and blended yarns. For custom yarn spinning, bespoke multi-gauge jacquards, or exclusive Pantone-dyed fibers, our production run MOQ is 1,200 units per colorway.'
  },
  {
    id: 'faq-2',
    question: 'How quickly can you deliver prototype samples and tech pack strike-offs?',
    answer:
      'Proto samples and gauge tension swatches are knitted and dispatched within 48 to 72 hours from tech pack approval. Complete pre-production (PP) fit samples with customized trim packages, woven labels, and retail hangtags typically ship within 7–10 working days via international express courier.'
  },
  {
    id: 'faq-3',
    question: 'Can you match custom Pantone shade references and develop custom yarn blends?',
    answer:
      'Yes. Our in-house spectrophotometry lab and automated dyeing plant match PMS swatches within a strict ΔE < 0.5 tolerance. We develop and knit 100% Merino wool, cashmere-cotton, combed organic cotton, alpaca, and recycled poly blends across 3-gauge heavy knits up to 16-gauge ultra-fine computerized bays.'
  },
  {
    id: 'faq-4',
    question: 'What are your export terms, standard lead times, and FOB logistics ports?',
    answer:
      'Bulk production lead times range between 30 and 45 days post-PP approval. We operate on FOB Incoterms via Ludhiana ICD Dry Port (with dedicated container rail transit to Nhava Sheva / JNPT Mumbai) or CIF air freight via Delhi (DEL) / Amritsar (ATQ) airports for expedited capsule drops.'
  },
  {
    id: 'faq-5',
    question: 'What quality control and pre-shrunk standards are applied to bulk shipments?',
    answer:
      'Every production batch undergoes automated steam-tunnel conditioning, pre-shrunk dimensional stabilization (guaranteeing < 3% residual shrinkage), and four-point fabric inspection. All finished garments are needle-detector scanned, barcode verified, moisture-barrier sealed, and palletized for export container transit.'
  }
];

export default function FaqSection() {
  const { t } = useLanguage();
  // Independent open/collapse state so each FAQ div expands and collapses downwards
  // without shifting previous divs or moving the expand/collapse symbol from its position.
  const [openIds, setOpenIds] = useState(() => new Set());

  const toggleFaq = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <section className="faq-section-wrap" id="faqs" aria-label={t("Frequently Asked Questions")}>
      <div className="faq-container">
        {/* Centered Title with No Line */}
        <div className="category-title-row faq-title-row">
          <h2 className="category-heading">{t("FREQUENTLY ASKED QUESTIONS")}</h2>
        </div>
        <p className="faq-sub">
          {t("Essential details on minimum orders, prototyping, yarn development & FOB export logistics")}
        </p>

        {/* Left-Flush FAQ Items */}
        <div className="faq-list">
          {FAQS.map((faq, index) => {
            const isOpen = openIds.has(faq.id);
            return (
              <div
                key={faq.id}
                className={`faq-item ${isOpen ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  className="faq-question-btn"
                  onClick={() => toggleFaq(faq.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${faq.id}`}
                  id={`faq-btn-${faq.id}`}
                >
                  <div className="faq-question-left">
                    <span className="faq-index">0{index + 1}</span>
                    <span className="faq-question-text">{t(faq.question)}</span>
                  </div>

                  {/* '+' that springs and rotates 45deg to become 'x' */}
                  <span
                    className={`faq-toggle-icon ${isOpen ? 'is-open' : ''}`}
                    aria-hidden="true"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>

                {/* Spring collapsible answer container */}
                <div
                  id={`faq-answer-${faq.id}`}
                  role="region"
                  aria-labelledby={`faq-btn-${faq.id}`}
                  className={`faq-answer-collapse ${isOpen ? 'is-open' : ''}`}
                >
                  <div className="faq-answer-inner">
                    <p className="faq-answer-text">{t(faq.answer)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
