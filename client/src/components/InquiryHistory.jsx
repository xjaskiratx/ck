import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useEffect, useState } from 'react';
import { api } from '../utils/api';
import { INQUIRY_STATUS, inquiryDate, formatQuoteTotal } from '../data/inquiries';

const PAGE_SIZE = 20;

export default function InquiryHistory({ accountId }) {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [before, setBefore] = useState(null);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ limit: PAGE_SIZE + 1 });
    if (before) params.set('before', before);
    api(`/inquiries?${params}`, { signal: controller.signal, headers: { 'X-Account-Id': accountId } })
      .then((page) => {
        if (controller.signal.aborted) return;
        setItems((previous) => [...(before ? previous : []), ...page.slice(0, PAGE_SIZE)]);
        setHasMore(page.length > PAGE_SIZE);
        setLoading(false);
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        setError(failure.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [accountId, before, retry]);

  return (
    <section className="drawer-content" aria-label={t("Inquiry history")} aria-busy={loading} data-lenis-prevent>
      <h4 className="drawer-section-heading">{t("Inquiry history")}</h4>
      {items.map((inquiry) => (
        <details key={inquiry._id} className="drawer-inquiry-record">
          <summary>
            <strong>{t(INQUIRY_STATUS[inquiry.status] || inquiry.status)}</strong>
            <time dateTime={inquiry.createdAt}>{inquiryDate.format(new Date(inquiry.createdAt))}</time>
            <span className="drawer-inquiry-reference">{inquiry.reference}</span>
          </summary>
          <ul>
            {inquiry.items.map((item, index) => (
              <li key={item._id || `${item.id}-${index}`}>{item.title || item.id} × {item.quantity}</li>
            ))}
          </ul>
          {inquiry.quote?.totalPaise > 0 && (
            <div className="inquiry-record-quote">
              <strong>{t("Quote total")} {formatQuoteTotal(inquiry.quote.totalPaise)}</strong>
              {inquiry.quote.terms && <p>{inquiry.quote.terms}</p>}
            </div>
          )}
        </details>
      ))}
      {loading && <p role="status">{t("Loading inquiries…")}</p>}
      {error && (
        <div role="alert">
          <p>{t(error)}</p>
          <button type="button" className="drawer-mini-btn" onClick={() => {
            setError('');
            setLoading(true);
            setRetry((value) => value + 1);
          }}>{t("Retry")}</button>
        </div>
      )}
      {!loading && !error && items.length === 0 && <p>{t("No past inquiries")}</p>}
      {!loading && !error && hasMore && (
        <button type="button" className="drawer-mini-btn" onClick={() => {
          setLoading(true);
          setBefore(items.at(-1)._id);
        }}>{t("Load older inquiries")}</button>
      )}
    </section>
  );
}
