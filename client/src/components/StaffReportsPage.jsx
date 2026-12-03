import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageProvider.js';
import { api } from '../utils/api';
import { replacePageUrl } from '../utils/pageNavigation';
import Header from './Header';
import StaffDateFilter from './StaffDateFilter';

const reportLinks = {
  'traffic-attribution': 'Traffic attribution',
  'session-analytics': 'Session analytics',
  'buyer-demographics': 'Buyer demographics',
};

const attributionColumns = [['source', 'Source'], ['medium', 'Medium'], ['campaign', 'Campaign']];
const sessionMetrics = [
  ['visits', 'Visits'],
  ['pageViews', 'Page views'],
  ['bounced', 'Bounced visits'],
  ['searchVisits', 'Catalogue searches'],
  ['wishlistVisits', 'Wishlist activity'],
  ['inquiryBagVisits', 'Inquiry bag activity'],
  ['whatsappVisits', 'WhatsApp clicks'],
  ['signInVisits', 'Sign-ins'],
  ['signUpVisits', 'Sign-ups'],
  ['inquiryVisits', 'Inquiry submissions'],
];

function ReportTable({ title, columns, rows, rowKey, format }) {
  const { t } = useLanguage();
  return (
    <section aria-label={t(title)}>
      <h2>{t(title)}</h2>
      {rows.length === 0 ? <p className="staff-queue-empty">{t('No data recorded yet.')}</p> : (
        <div className="staff-report-table" role="region" aria-label={t(title)} tabIndex={0}>
          <table aria-label={t(title)}>
            <thead><tr>{columns.map(([key, label]) => <th key={key} scope="col">{t(label)}</th>)}</tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={JSON.stringify(rowKey.map((key) => row[key]))}>
                  {columns.map(([key]) => <td key={key}>{format(row[key], key)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const BUDGET_LABELS = {
  below_75k: 'Below ₹75,000',
  '75k_125k': '₹75,000 – ₹1,25,000',
  '125k_175k': '₹1,25,000 – ₹1,75,000',
  '175k_225k': '₹1,75,000 – ₹2,25,000',
  above_225k: 'Above ₹2,25,000',
};

function ReportContent({ report, data }) {
  const { language, t } = useLanguage();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const numbers = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const format = (value, key) => {
    if (key === 'bounceRate') return percent.format(value);
    if (key === 'budgetRange') return value ? t(BUDGET_LABELS[value] || value) : t('Unspecified');
    if (key === 'interestedCategories') return Array.isArray(value) && value.length ? value.join(', ') : t('Unspecified');
    if (typeof value === 'number') return numbers.format(value);
    return value || t('Unspecified');
  };
  const attributionKey = attributionColumns.map(([key]) => key);

  if (report === 'buyer-demographics') {
    return (
      <ReportTable title="Buyer profiles" rows={data.buyerProfiles}
        columns={[
          ['businessType', 'Business type'],
          ['budgetRange', 'Budget range'],
          ['interestedCategories', 'Interested categories'],
          ['state', 'State'],
          ['city', 'City'],
          ['buyers', 'Buyers'],
        ]}
        rowKey={['businessType', 'budgetRange', 'interestedCategories', 'state', 'city']} format={format} />
    );
  }

  if (report === 'session-analytics') {
    const totals = Object.fromEntries(sessionMetrics.map(([key]) => [
      key, data.sources.reduce((sum, row) => sum + row[key], 0),
    ]));
    return (
      <>
        <dl className="staff-report-metrics">
          {[...sessionMetrics, ['bounceRate', 'Bounce rate']].map(([key, label]) => (
            <div key={key} className="staff-inquiry-card">
              <dt>{t(label)}</dt>
              <dd>{key === 'bounceRate' && !totals.visits
                ? '—'
                : format(key === 'bounceRate' ? totals.bounced / totals.visits : totals[key], key)}</dd>
            </div>
          ))}
        </dl>
        <ReportTable title="Session activity by source" rows={data.sources}
          columns={[...attributionColumns, ...sessionMetrics, ['bounceRate', 'Bounce rate']]}
          rowKey={attributionKey} format={format} />
      </>
    );
  }

  return (
    <>
      <ReportTable title="Visits by source and campaign" rows={data.sources}
        columns={[...attributionColumns, ['visits', 'Visits'], ['pageViews', 'Page views']]}
        rowKey={attributionKey} format={format} />
      <ReportTable title="Buyer sign-ups by source and campaign" rows={data.signupSources}
        columns={[...attributionColumns, ['signups', 'Sign-ups']]}
        rowKey={attributionKey} format={format} />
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
    setDateQuery(query);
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
        <StaffDateFilter label="Filter by report date" onApply={applyDates}
          from={params.get('from') || ''} to={params.get('to') || ''} {...dateLimits} />
        <div className={`staff-queue-transition${fading ? ' is-fading' : ''}`}>
          {result.data ? (
            <>
              <p className="staff-queue-notice">
                {dateFormatter.formatRange(new Date(`${result.data.from}T00:00:00+05:30`), new Date(`${result.data.to}T00:00:00+05:30`))}
              </p>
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
