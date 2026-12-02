import React, { useState } from 'react';
import { useLanguage } from '../i18n/LanguageProvider.js';

export default function StaffDateFilter({ label, onApply, from = '', to = '', min, max }) {
  const { t } = useLanguage();
  const [error, setError] = useState('');
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);

  return (
    <form className="staff-date-filter" aria-label={t(label)} onChange={() => setError('')} onReset={(event) => {
      event.preventDefault();
      setError('');
      setStart('');
      setEnd('');
      onApply('');
    }} onSubmit={(event) => {
      event.preventDefault();
      if (start && end && start > end) {
        setError('The end date must be on or after the start date.');
        return;
      }
      const params = new URLSearchParams();
      if (start) params.set('from', start);
      if (end) params.set('to', end);
      setError('');
      onApply(params.toString());
    }}>
      <label>{t('From date')}<input name="from" type="date" value={start} onChange={(event) => setStart(event.target.value)} min={min} max={max} /></label>
      <label>{t('To date')}<input name="to" type="date" value={end} onChange={(event) => setEnd(event.target.value)} min={min} max={max} /></label>
      <div className="staff-date-actions">
        <button type="submit" className="drawer-mini-btn">{t('Apply dates')}</button>
        <button type="reset" className="drawer-mini-btn">{t('Clear dates')}</button>
      </div>
      {error && <p role="alert">{t(error)}</p>}
    </form>
  );
}
