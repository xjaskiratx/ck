import React, { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { business } from '../data/seoPages.js';
import { navigateTo } from '../utils/pageNavigation';
import { fireAdConversionOnce, readThankYouContext } from '../utils/thankYou';

export default function ThankYouPage() {
  const { t } = useLanguage();
  const [context] = useState(() => readThankYouContext(window.location.search));
  const isInquiry = context.event === 'inquiry';

  useEffect(() => {
    fireAdConversionOnce(context);
  }, [context]);

  const continueHref = context.returnTo && context.returnTo !== '/' ? context.returnTo : '/catalogue';
  const continueLabel = context.returnTo && context.returnTo !== '/'
    ? t('Continue where you left off')
    : t('Browse Full Catalogue');

  const whatsappText = isInquiry && context.reference
    ? `Hi Chaman Knit, I just submitted wholesale inquiry ${context.reference}. Please share the quote.`
    : 'Hi Chaman Knit, I just signed in to the wholesale catalogue and would like assistance.';
  // business.whatsapp already carries its own ?text=, so build the link from the number.
  const whatsappHref = `https://wa.me/${business.phone.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <main className="wholesale-page thank-you-page" id="thank-you-page">
      <section className="thank-you-card" aria-labelledby="thank-you-heading">
        <div className="thank-you-badge" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <p className="thank-you-eyebrow">
          {/* Buyers sign in with name + number, no code, so "Signed in" rather than "verified". */}
          {isInquiry ? t('Inquiry Received') : t('Signed in')}
        </p>

        <h1 id="thank-you-heading" className="thank-you-title">
          {isInquiry
            ? t('Thank you! Your wholesale inquiry has been submitted.')
            : t('Thank you for signing in to Chaman Knit!')}
        </h1>

        <p className="thank-you-desc">
          {isInquiry
            ? t('Our merchandising desk has received your inquiry bag and will connect with you shortly with wholesale pricing and dispatch details.')
            : t('You now have full access to our wholesale catalogue, pricing details, wishlist, and inquiry bag.')}
        </p>

        {isInquiry && context.reference && (
          <div className="thank-you-ref-box" role="status">
            <span className="thank-you-ref-label">{t('Inquiry Reference')}</span>
            <strong className="thank-you-ref-code">{context.reference}</strong>
            {context.itemCount > 0 && (
              <span className="thank-you-ref-meta">
                {context.itemCount} {context.itemCount === 1 ? t('style included') : t('styles included')}
              </span>
            )}
          </div>
        )}

        <div className="thank-you-actions">
          <a
            href={continueHref}
            className="btn btn-primary thank-you-btn-primary"
            onClick={(e) => {
              e.preventDefault();
              navigateTo(continueHref);
            }}
          >
            {continueLabel}
          </a>

          <a
            href="/"
            className="btn thank-you-btn-secondary"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/');
            }}
          >
            {t('Back to Home')}
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn thank-you-btn-whatsapp"
          >
            {t('Chat on WhatsApp')}
          </a>
        </div>

        <p className="thank-you-note">
          {t('This page will not refresh automatically. Use the buttons above whenever you are ready to continue.')}
        </p>
      </section>
    </main>
  );
}
