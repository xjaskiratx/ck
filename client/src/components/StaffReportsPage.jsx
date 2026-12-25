import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { api } from '../utils/api';
import { replacePageUrl } from '../utils/pageNavigation';
import {
  SESSION_METRICS,
  computeSessionTotals,
  formatBudgetRange,
  formatBusinessType,
  formatSourceLabel,
  hasNonEmptyColumn,
} from '../utils/reportFormatting.js';
import Header from './Header';
import StaffDateFilter from './StaffDateFilter';

const reportLinks = {
  'traffic-attribution': 'Traffic attribution',
  'session-analytics': 'Session analytics',
  'buyer-demographics': 'Buyer demographics',
  'buyer-leads': 'Buyer leads',
};

const NUMERIC_KEYS = new Set([
  'visits',
  'pageViews',
  'bounced',
  'searchVisits',
  'wishlistVisits',
  'inquiryBagVisits',
  'whatsappVisits',
  'signInVisits',
  'signUpVisits',
  'inquiryVisits',
  'bounceRate',
  'signups',
  'buyers',
  'inquiries',
  'meetings',
]);

const DEFAULT_ROW_LIMIT = 15;

function CategoryChips({ categories, t }) {
  const [expanded, setExpanded] = useState(false);
  if (!Array.isArray(categories) || categories.length === 0) {
    return <span className="staff-cell-muted">—</span>;
  }
  const visible = expanded ? categories : categories.slice(0, 3);
  const hiddenCount = categories.length - visible.length;
  return (
    <div className="staff-chip-list">
      {visible.map((cat) => (
        <span key={cat} className="staff-chip">{cat}</span>
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          className="staff-chip staff-chip-toggle"
          onClick={() => setExpanded(true)}
        >
          +{hiddenCount} {t('more')}
        </button>
      )}
      {expanded && categories.length > 3 && (
        <button
          type="button"
          className="staff-chip staff-chip-toggle"
          onClick={() => setExpanded(false)}
        >
          {t('Show less')}
        </button>
      )}
    </div>
  );
}

function MetricStrip({ items }) {
  return (
    <dl className="staff-report-metrics">
      {items.map(({ key, label, value }) => (
        <div key={key} className="staff-inquiry-card">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReportTable({
  title,
  columns,
  rows,
  rowKey,
  format,
  searchable = false,
  defaultSortKey = null,
  collapsible = false,
}) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(() => (defaultSortKey ? { key: defaultSortKey, dir: 'desc' } : null));
  const [showAll, setShowAll] = useState(false);

  const visibleColumns = useMemo(
    () => columns.filter(([key]) => (key === 'medium' || key === 'campaign' ? hasNonEmptyColumn(rows, key) : true)),
    [columns, rows]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q
      ? rows.filter((row) =>
          visibleColumns.some(([key]) => {
            const val = row[key];
            if (key === 'name') {
              return String(row.name ?? '').toLowerCase().includes(q) || String(row.phone ?? '').toLowerCase().includes(q);
            }
            if (key === 'location') {
              return String(row.city ?? '').toLowerCase().includes(q) || String(row.state ?? '').toLowerCase().includes(q);
            }
            if (key === 'source') {
              const info = formatSourceLabel(val);
              return info.label.toLowerCase().includes(q) || info.raw.toLowerCase().includes(q);
            }
            if (Array.isArray(val)) return val.some((v) => String(v).toLowerCase().includes(q));
            return String(val ?? '').toLowerCase().includes(q);
          })
        )
      : rows;

    if (sort) {
      const { key, dir } = sort;
      const mult = dir === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (typeof av === 'number' || typeof bv === 'number') {
          return ((Number(av) || 0) - (Number(bv) || 0)) * mult;
        }
        return String(av ?? '').localeCompare(String(bv ?? '')) * mult;
      });
    }
    return list;
  }, [rows, visibleColumns, search, sort]);

  const shouldSlice = collapsible && !showAll && !search.trim() && filteredAndSorted.length > DEFAULT_ROW_LIMIT;
  const displayedRows = shouldSlice ? filteredAndSorted.slice(0, DEFAULT_ROW_LIMIT) : filteredAndSorted;

  function toggleSort(key) {
    setSort((prev) => {
      if (prev && prev.key === key) {
        return { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' };
      }
      return { key, dir: NUMERIC_KEYS.has(key) ? 'desc' : 'asc' };
    });
  }

  return (
    <section className="staff-report-section" aria-label={t(title)}>
      <div className="staff-report-section-head">
        <div>
          <h2>{t(title)}</h2>
          {rows.length > 0 && (
            <span className="staff-report-count">
              {displayedRows.length === filteredAndSorted.length
                ? `${filteredAndSorted.length} ${filteredAndSorted.length === 1 ? t('row') : t('rows')}`
                : `${displayedRows.length} / ${filteredAndSorted.length} ${t('rows')}`}
            </span>
          )}
        </div>
        {searchable && rows.length > 6 && (
          <input
            type="search"
            className="staff-report-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Filter rows…')}
            aria-label={t('Filter rows')}
          />
        )}
      </div>

      {rows.length === 0 ? (
        <p className="staff-queue-empty">{t('No data recorded yet.')}</p>
      ) : filteredAndSorted.length === 0 ? (
        <p className="staff-queue-empty">{t('No matching rows found.')}</p>
      ) : (
        <>
          <div className="staff-report-table" role="region" aria-label={t(title)} tabIndex={0}>
            <table aria-label={t(title)}>
              <thead>
                <tr>
                  {visibleColumns.map(([key, label]) => {
                    const isNum = NUMERIC_KEYS.has(key);
                    const isSorted = sort?.key === key;
                    return (
                      <th key={key} scope="col" className={isNum ? 'is-num' : undefined}>
                        <button
                          type="button"
                          className="staff-sort-btn"
                          onClick={() => toggleSort(key)}
                          aria-label={`${t('Sort by')} ${t(label)}`}
                        >
                          <span>{t(label)}</span>
                          <span className={`staff-sort-arrow${isSorted ? ' is-active' : ''}`} aria-hidden="true">
                            {isSorted ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {displayedRows.map((row, idx) => (
                  <tr key={`${JSON.stringify(rowKey.map((key) => row[key]))}-${idx}`}>
                    {visibleColumns.map(([key]) => (
                      <td key={key} className={NUMERIC_KEYS.has(key) ? 'is-num' : undefined}>
                        {format(row[key], key, row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {collapsible && !search.trim() && filteredAndSorted.length > DEFAULT_ROW_LIMIT && (
            <div className="staff-report-more">
              <button
                type="button"
                className="drawer-mini-btn"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll
                  ? `${t('Show top')} ${DEFAULT_ROW_LIMIT}`
                  : `${t('Show all')} ${filteredAndSorted.length} ${t('rows')}`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function ReportContent({ report, data }) {
  const { language, t } = useLanguage();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const percent = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale]
  );
  const dateTime = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }),
    [locale]
  );

  const format = (value, key, row) => {
    if (key === 'name' && row) {
      const phone = typeof row.phone === 'string' ? row.phone : '';
      const waDigits = phone.replace(/[^\d]/g, '');
      return (
        <span className="staff-lead-cell">
          <strong>{row.name || '—'}</strong>
          {phone && (
            <span className="staff-lead-links">
              <a href={`tel:${phone}`}>{phone}</a>
              {waDigits && (
                <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer">
                  {t('WhatsApp')}
                </a>
              )}
            </span>
          )}
        </span>
      );
    }
    if (key === 'location' && row) {
      const text = [row.city, row.state].filter(Boolean).join(', ');
      return text || <span className="staff-cell-muted">—</span>;
    }
    if (key === 'signedUpAt' || key === 'lastLoginAt') {
      if (!value) return <span className="staff-cell-muted">—</span>;
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? <span className="staff-cell-muted">—</span> : dateTime.format(d);
    }
    if (key === 'otpVerified') {
      return (
        <span className={`staff-chip${value ? ' is-verified' : ''}`}>
          {t(value ? 'OTP' : 'No OTP')}
        </span>
      );
    }
    if (key === 'source') {
      const { label, raw } = formatSourceLabel(value);
      const showRaw = raw && raw.toLowerCase() !== label.toLowerCase();
      return (
        <span className="staff-source-cell">
          <strong>{label}</strong>
          {showRaw && <small>{raw}</small>}
        </span>
      );
    }
    if (key === 'businessType') {
      const formatted = formatBusinessType(value);
      return formatted ? t(formatted) : <span className="staff-cell-muted">—</span>;
    }
    if (key === 'bounceRate') return typeof value === 'number' ? percent.format(value) : <span className="staff-cell-muted">—</span>;
    if (key === 'budgetRange') return value ? t(formatBudgetRange(value)) : <span className="staff-cell-muted">—</span>;
    if (key === 'interestedCategories') return <CategoryChips categories={value} t={t} />;
    if (typeof value === 'number') return numbers.format(value);
    if (!value) return <span className="staff-cell-muted">—</span>;
    return value;
  };

  const sources = data.sources || [];
  const signupSources = data.signupSources || [];
  const buyerProfiles = data.buyerProfiles || [];
  const buyerLeads = data.buyerLeads || [];
  const totals = computeSessionTotals(sources);
  const attributionColumns = [['source', 'Source'], ['medium', 'Medium'], ['campaign', 'Campaign']];
  const attributionKey = attributionColumns.map(([key]) => key);

  if (report === 'buyer-leads') {
    const withProfile = buyerLeads.filter((r) => r.businessType || r.budgetRange || (r.interestedCategories && r.interestedCategories.length)).length;
    const withInquiries = buyerLeads.filter((r) => Number(r.inquiries) > 0).length;
    const withMeetings = buyerLeads.filter((r) => Number(r.meetings) > 0).length;
    const verified = buyerLeads.filter((r) => r.otpVerified).length;

    return (
      <>
        <MetricStrip items={[
          { key: 'totalLeads', label: t('Buyer leads'), value: numbers.format(buyerLeads.length) },
          { key: 'withProfile', label: t('With profile'), value: numbers.format(withProfile) },
          { key: 'withInquiries', label: t('With inquiries'), value: numbers.format(withInquiries) },
          { key: 'withMeetings', label: t('With meetings'), value: numbers.format(withMeetings) },
          { key: 'verified', label: t('OTP verified'), value: numbers.format(verified) },
        ]} />
        <ReportTable
          title="Registered buyer leads"
          rows={buyerLeads}
          columns={[
            ['name', 'Buyer'],
            ['signedUpAt', 'Signed up'],
            ['lastLoginAt', 'Last sign-in'],
            ['source', 'Source'],
            ['businessType', 'Business type'],
            ['budgetRange', 'Budget range'],
            ['interestedCategories', 'Interested categories'],
            ['location', 'Location'],
            ['inquiries', 'Inquiries'],
            ['meetings', 'Meetings'],
            ['otpVerified', 'Verified'],
          ]}
          rowKey={['id']}
          format={format}
          searchable
          collapsible
          defaultSortKey="signedUpAt"
        />
      </>
    );
  }

  if (report === 'buyer-demographics') {
    const totalBuyers = buyerProfiles.reduce((sum, r) => sum + (Number(r.buyers) || 0), 0);
    const bizTypes = new Set(buyerProfiles.map((r) => r.businessType).filter(Boolean)).size;
    const withLocation = buyerProfiles.filter((r) => r.state || r.city).length;
    const budgetCounts = new Map();
    for (const r of buyerProfiles) {
      if (!r.budgetRange) continue;
      budgetCounts.set(r.budgetRange, (budgetCounts.get(r.budgetRange) || 0) + (Number(r.buyers) || 0));
    }
    let topBudget = '—';
    let topBudgetCount = 0;
    for (const [k, count] of budgetCounts.entries()) {
      if (count > topBudgetCount) {
        topBudget = t(formatBudgetRange(k));
        topBudgetCount = count;
      }
    }

    return (
      <>
        <MetricStrip items={[
          { key: 'totalBuyers', label: t('Buyer profiles'), value: numbers.format(totalBuyers) },
          { key: 'segments', label: t('Unique segments'), value: numbers.format(buyerProfiles.length) },
          { key: 'bizTypes', label: t('Business types'), value: numbers.format(bizTypes) },
          { key: 'topBudget', label: t('Top budget range'), value: topBudget },
          { key: 'located', label: t('With location'), value: `${withLocation} / ${buyerProfiles.length}` },
        ]} />
        <ReportTable
          title="Buyer profiles"
          rows={buyerProfiles}
          columns={[
            ['businessType', 'Business type'],
            ['budgetRange', 'Budget range'],
            ['interestedCategories', 'Interested categories'],
            ['state', 'State'],
            ['city', 'City'],
            ['buyers', 'Buyers'],
          ]}
          rowKey={['businessType', 'budgetRange', 'interestedCategories', 'state', 'city']}
          format={format}
          defaultSortKey="buyers"
        />
      </>
    );
  }

  if (report === 'session-analytics') {
    return (
      <>
        <MetricStrip items={[
          ...SESSION_METRICS.map(([key, label]) => ({
            key,
            label: t(label),
            value: numbers.format(totals[key]),
          })),
          {
            key: 'bounceRate',
            label: t('Bounce rate'),
            value: totals.bounceRate === null ? '—' : percent.format(totals.bounceRate),
          },
        ]} />
        <ReportTable
          title="Session activity by source"
          rows={sources}
          columns={[...attributionColumns, ...SESSION_METRICS, ['bounceRate', 'Bounce rate']]}
          rowKey={attributionKey}
          format={format}
          searchable
          collapsible
          defaultSortKey="visits"
        />
      </>
    );
  }

  const totalSignups = signupSources.reduce((sum, r) => sum + (Number(r.signups) || 0), 0);
  const signupRate = totals.visits > 0 ? percent.format(totalSignups / totals.visits) : '—';

  return (
    <>
      <MetricStrip items={[
        { key: 'visits', label: t('Total visits'), value: numbers.format(totals.visits) },
        { key: 'pageViews', label: t('Page views'), value: numbers.format(totals.pageViews) },
        { key: 'signups', label: t('Buyer sign-ups'), value: numbers.format(totalSignups) },
        { key: 'sources', label: t('Traffic sources'), value: numbers.format(sources.length) },
        { key: 'rate', label: t('Sign-up rate'), value: signupRate },
      ]} />
      <ReportTable
        title="Visits by source"
        rows={sources}
        columns={[...attributionColumns, ['visits', 'Visits'], ['pageViews', 'Page views']]}
        rowKey={attributionKey}
        format={format}
        searchable
        collapsible
        defaultSortKey="visits"
      />
      <ReportTable
        title="Buyer sign-ups by source"
        rows={signupSources}
        columns={[...attributionColumns, ['signups', 'Sign-ups']]}
        rowKey={attributionKey}
        format={format}
        defaultSortKey="signups"
      />
    </>
  );
}

function StaffReport({ accountId, report, onSelectReport }) {
  const { t, language } = useLanguage();
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);
  const [dateQuery, setDateQuery] = useState(() => window.location.search.slice(1));
  const [dateLimits, setDateLimits] = useState({});
  const [selectedReport, setSelectedReport] = useState(report);
  const [fading, setFading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState('');
  const fadeTimer = useRef(null);
  const params = new URLSearchParams(dateQuery);
  const search = dateQuery ? `?${dateQuery}` : '';
  const dateFormatter = new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-IN', {
    dateStyle: 'medium', timeZone: 'Asia/Kolkata',
  });

  useEffect(() => () => clearTimeout(fadeTimer.current), []);

  function chooseReport(path) {
    clearTimeout(fadeTimer.current);
    setSelectedReport(path);
    replacePageUrl(window.history.state, `/staff/reports/${path}${search}`);
    if (path === report || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onSelectReport(path);
      setFading(false);
      return;
    }
    setFading(true);
    fadeTimer.current = setTimeout(() => {
      onSelectReport(path);
      setFading(false);
    }, 160);
  }

  useEffect(() => {
    const controller = new AbortController();
    api('/analytics/reports' + search, { signal: controller.signal, headers: { 'X-Account-Id': accountId } })
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult({ data });
        setDateLimits({ min: data.minDate, max: data.maxDate });
      })
      .catch(({ status, message }) => {
        if (controller.signal.aborted) return;
        const error = status === 400 ? message
          : [401, 403, 409].includes(status) ? 'Staff access required.' : 'Could not load the report.';
        setResult({ error, retryable: !status || status >= 500 });
      });
    return () => controller.abort();
  }, [accountId, attempt, search]);

  function applyDates(query) {
    if (query === dateQuery) return;
    replacePageUrl(window.history.state, window.location.pathname + (query ? `?${query}` : ''));
    setResult({});
    setDownloadNote('');
    setDateQuery(query);
  }

  async function handleDownloadAll() {
    if (!result.data || downloading) return;
    setDownloading(true);
    setDownloadNote('');
    try {
      const { downloadReportsXlsx } = await import('../utils/exportReportsXlsx.js');
      const info = await downloadReportsXlsx(result.data);
      const kb = (info.bytes / 1024).toFixed(1);
      setDownloadNote(`${t('Downloaded')} ${info.sheets} ${t('sheets')} (${kb} KB)`);
    } catch {
      setDownloadNote(t('Could not create Excel file.'));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="staff-queue-layout">
      <nav className="staff-status-filter staff-report-nav" aria-label={t('Reports')}>
        {Object.entries(reportLinks).map(([path, label]) => (
          <button
            key={path}
            type="button"
            aria-pressed={selectedReport === path}
            onClick={() => chooseReport(path)}
          >
            {t(label)}
          </button>
        ))}
      </nav>
      <div className="staff-results staff-report-content">
        <StaffDateFilter
          label="Filter by report date"
          onApply={applyDates}
          from={params.get('from') || ''}
          to={params.get('to') || ''}
          {...dateLimits}
        />
        <div className={`staff-queue-transition${fading ? ' is-fading' : ''}`}>
          {result.data ? (
            <>
              <div className="staff-report-toolbar">
                <p className="staff-queue-notice">
                  {dateFormatter.formatRange(
                    new Date(`${result.data.from}T00:00:00+05:30`),
                    new Date(`${result.data.to}T00:00:00+05:30`)
                  )}
                  <span className="staff-report-days"> · {result.data.days} {t('days')}</span>
                </p>
                <div className="staff-report-export">
                  <button
                    type="button"
                    className="btn btn-primary staff-download-btn"
                    disabled={downloading}
                    onClick={handleDownloadAll}
                  >
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    <span>{downloading ? t('Preparing Excel…') : t('Download all (.xlsx)')}</span>
                  </button>
                  {downloadNote && <span className="staff-download-note" role="status">{downloadNote}</span>}
                </div>
              </div>
              <ReportContent report={report} data={result.data} />
            </>
          ) : result.error ? (
            <div className="staff-queue-empty">
              <p role="alert">{t(result.error)}</p>
              {result.retryable && (
                <button className="drawer-mini-btn" type="button" onClick={() => {
                  setResult({});
                  setAttempt((current) => current + 1);
                }}>{t('Retry')}</button>
              )}
            </div>
          ) : <p role="status">{t('Loading report…')}</p>}
        </div>
      </div>
    </div>
  );
}

export default function StaffReportsPage({ report = 'traffic-attribution' }) {
  const { t } = useLanguage();
  const { user, sessionLoading, openAuthModal } = useAuth();
  const [activeReport, setActiveReport] = useState(report);

  return (
    <>
      <Header workspace />
      <main className="staff-inquiries staff-reports">
        <div className="staff-queue-heading">
          <a
            href={['staff', 'admin'].includes(user?.role) ? '/staff/inquiries' : '/'}
            className="drawer-mini-btn staff-back"
            aria-label={t(['staff', 'admin'].includes(user?.role) ? 'Back to staff queue' : 'Back to storefront')}
            onClick={(e) => {
              if (window.opener || window.history.length <= 1) {
                e.preventDefault();
                window.close();
              }
            }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5m7-7-7 7 7 7" />
            </svg>
          </a>
          <h1>{t(reportLinks[activeReport])}</h1>
        </div>
        {sessionLoading ? <p role="status">{t('Checking your session…')}</p> : ['staff', 'admin'].includes(user?.role) ? (
          <StaffReport key={user.id} accountId={user.id} report={activeReport} onSelectReport={setActiveReport} />
        ) : (
          <div className="staff-queue-empty">
            <p>{t('Staff access required.')}</p>
            {!user && <button type="button" className="btn btn-primary" onClick={openAuthModal}>{t('Sign in')}</button>}
          </div>
        )}
      </main>
    </>
  );
}
