import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { INQUIRY_STATUS, inquiryDate, formatQuoteTotal } from '../data/inquiries';
import Header from './Header';
import StaffDateFilter from './StaffDateFilter';

function InquiryEditor({ inquiry, accountId, onUpdate, canEdit }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [total, setTotal] = useState(inquiry.quote?.totalPaise ? String(inquiry.quote.totalPaise / 100) : '');
  const [terms, setTerms] = useState(inquiry.quote?.terms || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { buyer, items, status } = inquiry;

  async function update(status, quote) {
    setSaving(true);
    setError('');
    try {
      const updated = await api(`/staff/inquiries/${inquiry._id}`, {
        method: 'PATCH',
        headers: { 'X-Account-Id': accountId },
        body: { status, quote, revision: inquiry.revision },
      });
      onUpdate(updated);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  function saveQuote(event) {
    event.preventDefault();
    const value = total.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
      setError('Enter a positive amount with up to two decimal places.');
      return;
    }
    const [rupees, fraction = ''] = value.split('.');
    const totalPaise = Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) {
      setError('Enter a valid positive amount.');
      return;
    }
    void update('quoted', { totalPaise, terms });
  }

  return (
    <article className={`staff-inquiry-card${expanded ? ' is-expanded' : ''}`}>
      <button type="button" className="staff-inquiry-summary" aria-expanded={expanded}
        aria-controls={`staff-inquiry-${inquiry._id}`} onClick={() => setExpanded((open) => !open)}>
        <span className="staff-inquiry-identity">
          <strong>{buyer.company}</strong>
          <small>{inquiry.reference} · {inquiryDate.format(new Date(inquiry.createdAt))}</small>
        </span>
        <span className="staff-status-pill" data-status={status}>{INQUIRY_STATUS[status] || status}</span>
        <span className="staff-inquiry-chevron" aria-hidden="true" />
      </button>
      <div id={`staff-inquiry-${inquiry._id}`} className="staff-inquiry-expand"
        aria-hidden={!expanded} inert={expanded ? undefined : ''}>
      <div className="staff-inquiry-clip">
      <div className="staff-inquiry-body">
        <div className="staff-inquiry-details">
          <div>
            <h3>{t("Buyer details")}</h3>
            <p>{buyer.name}</p>
            <a href={`mailto:${buyer.email}`}>{buyer.email}</a>
            {buyer.notes && <p className="inquiry-record-quote">{buyer.notes}</p>}
          </div>
          <div>
            <h3>{t("Requested styles")}</h3>
            <ul>{items.map((item, index) => (
              <li key={item._id || `${item.id}-${index}`}>
                <span>{item.title || item.id}</span><strong>× {item.quantity}</strong>
              </li>
            ))}</ul>
          </div>
        </div>
        {inquiry.quote?.totalPaise > 0 && <p>{t("Current quote")} {formatQuoteTotal(inquiry.quote.totalPaise)}</p>}
        {canEdit && status === 'pending' && (
          <button className="btn btn-primary" type="button" disabled={saving} onClick={() => update('reviewed')}>{t("Mark reviewed")}</button>
        )}
        {canEdit && ['reviewed', 'quoted'].includes(status) && (
          <form className="staff-quote-form" onSubmit={saveQuote}>
            <label>{t("Quote total (INR)")}<input required inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} /></label>
            <label>{t("Terms for the buyer")}<textarea value={terms} maxLength={2000} onChange={(e) => setTerms(e.target.value)} /></label>
            <button className="btn btn-primary" disabled={saving}>{status === 'quoted' ? t("Update quote") : t("Publish quote")}</button>
          </form>
        )}
        {canEdit && status === 'quoted' && (
          <button type="button" className="drawer-mini-btn" disabled={saving} onClick={() => update('samples_dispatched')}>{t("Mark samples dispatched")}</button>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      </div>
      </div>
    </article>
  );
}

function StaffQueue({ accountId, status, query, clearSearch, dateParams, canEdit }) {
  const { t } = useLanguage();
  const [queue, setQueue] = useState([]);
  const [before, setBefore] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(dateParams);
    if (status) params.set('status', status);
    if (query) params.set('q', query);
    if (before) params.set('before', before);
    api(`/staff/inquiries?${params}`, { signal: controller.signal, headers: { 'X-Account-Id': accountId } })
      .then(({ items, nextCursor }) => {
        if (controller.signal.aborted) return;
        setQueue((previous) => before ? [...previous, ...items] : items);
        setNextCursor(nextCursor);
        setLoading(false);
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        setError(failure.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [accountId, status, query, before, refresh, dateParams]);

  function handleUpdate(updated) {
    setQueue((previous) => previous.flatMap((inquiry) => {
      if (inquiry._id !== updated._id) return [inquiry];
      return !status || updated.status === status ? [updated] : [];
    }));
    setNotice(`${updated.reference} · ${INQUIRY_STATUS[updated.status]}`);
  }

  return (
    <section className="staff-queue" aria-label={t("Review queue")} aria-busy={loading}>
      <div className="staff-queue-toolbar">
        <h2>{query ? t("Search results") : INQUIRY_STATUS[status] || 'All inquiries'}</h2>
        <button type="button" className="staff-refresh drawer-mini-btn" aria-label={t("Refresh queue")} title={t("Refresh queue")} onClick={() => {
          setError('');
          setLoading(true);
          setBefore(null);
          setRefresh((value) => value + 1);
        }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 4v5h-5M4 20v-5h5M4.8 9a8 8 0 0 1 13-3L20 9M4 15l2.2 3a8 8 0 0 0 13-3" />
          </svg>
        </button>
      </div>
      {query && <div className="staff-search-filter"><span>{query}</span><button className="drawer-mini-btn" type="button" onClick={clearSearch}>{t("Clear search")}</button></div>}
      {(loading || notice) && <p className="staff-queue-notice" role="status">{loading ? t("Loading inquiries…") : notice}</p>}
      {error && <p className="staff-queue-notice" role="alert">{error}</p>}
      {!loading && !error && queue.length === 0 && <p className="staff-queue-empty">{t("No inquiries in this view.")}</p>}
      {queue.map((inquiry) => (
        <InquiryEditor key={`${inquiry._id}:${inquiry.revision}`} inquiry={inquiry} accountId={accountId} onUpdate={handleUpdate} canEdit={canEdit} />
      ))}
      {!loading && !error && nextCursor && (
        <button type="button" className="drawer-mini-btn" onClick={() => {
          setLoading(true);
          setBefore(nextCursor);
        }}>{t("Load older inquiries")}</button>
      )}
    </section>
  );
}

export default function StaffInquiriesPage() {
  const { t } = useLanguage();
  const { user, sessionLoading, openAuthModal } = useAuth();
  const canEdit = user?.role === 'admin';
  const [status, setStatus] = useState('pending');
  const [selectedStatus, setSelectedStatus] = useState('pending');
  const [filterFading, setFilterFading] = useState(false);
  const [query, setQuery] = useState('');
  const [dateParams, setDateParams] = useState('');
  const [headerGap, setHeaderGap] = useState(null);
  const fadeTimer = useRef(null);

  useEffect(() => {
    const header = document.querySelector('.staff-header');
    const search = header?.querySelector('.navbar-search-box');
    if (!header || !search) return;
    const panel = search.parentElement;
    const divider = panel.querySelector('.search-dropdown-inner');
    const measure = () => {
      const borderBottom = Number.parseFloat(getComputedStyle(panel).borderBottomWidth) || 0;
      const dividerHeight = divider ? Number.parseFloat(getComputedStyle(divider).borderTopWidth) || 0 : 0;
      setHeaderGap(Math.max(0, header.getBoundingClientRect().bottom - search.getBoundingClientRect().bottom - borderBottom - dividerHeight));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(search);
    measure();
    return () => {
      observer.disconnect();
      clearTimeout(fadeTimer.current);
    };
  }, []);

  function chooseStatus(value, immediate = false) {
    clearTimeout(fadeTimer.current);
    setSelectedStatus(value);
    if (immediate || value === status || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStatus(value);
      setFilterFading(false);
      return;
    }
    setFilterFading(true);
    fadeTimer.current = setTimeout(() => {
      setStatus(value);
      setFilterFading(false);
    }, 160);
  }
  return (
    <>
      <Header inquiryDateParams={dateParams} onInquirySearch={(term) => { chooseStatus('', true); setQuery(term); }} />
      <main className="staff-inquiries" style={headerGap === null ? undefined : { '--staff-header-gap': `${headerGap}px` }}>
        <div className="staff-queue-heading">
          <a
            href="/"
            className="drawer-mini-btn staff-back"
            aria-label={t("Back to storefront")}
            title={t("Back to storefront")}
            onClick={(e) => {
              if (window.opener || window.history.length <= 1) {
                e.preventDefault();
                window.close();
              }
            }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5m7-7-7 7 7 7" />
            </svg>
          </a>
          <h1>{t("Staff inquiry queue")}</h1>
        </div>
        {sessionLoading ? <p role="status">{t("Checking your session…")}</p> : !canEdit && user?.role !== 'staff' ? (
          <div className="staff-queue-empty">
            <p>{t("Staff or admin access required.")}</p>
            {!user && <button type="button" className="btn btn-primary" onClick={openAuthModal}>{t("Sign in")}</button>}
          </div>
        ) : (
          <div className="staff-queue-layout">
            <nav className="staff-status-filter" aria-label={t("Inquiry status")}>
              {Object.entries({ '': 'All inquiries', ...INQUIRY_STATUS }).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={selectedStatus === value} onClick={() => chooseStatus(value)}>{t(label)}</button>
              ))}
            </nav>
            <div className="staff-results">
              {!canEdit && <p className="staff-queue-notice">{t("This view shows only inquiries from your own account.")}</p>}
              <StaffDateFilter label="Filter by inquiry date" onApply={setDateParams} />
              <div className={`staff-queue-transition${filterFading ? ' is-fading' : ''}`}>
                <StaffQueue key={JSON.stringify([user.id, status, query, dateParams])} accountId={user.id} status={status} query={query} dateParams={dateParams} clearSearch={() => setQuery('')} canEdit={canEdit} />
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
