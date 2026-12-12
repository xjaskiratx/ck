import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useState } from 'react';
// Only FAQs with a real answer (FAQ 6 is still "[ANSWER]" until Chaman Knit confirms it).
import { answeredFaqs as wholesaleFaqs } from '../data/seoPages';

const FAQS = wholesaleFaqs.map(([question, answer], index) => ({ id: `wholesale-${index + 1}`, question, answer }));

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
          {t("Answers to common questions from retailers")}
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
