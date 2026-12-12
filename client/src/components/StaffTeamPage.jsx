import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import Header from './Header';

// Admin only: create staff accounts (name, username, password, optional mobile), edit them,
// reset passwords and switch staff access off/on. Server: /api/manage/staff.
const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const emptyForm = { name: '', username: '', password: '', phone: '' };

function PasswordInput({ id, value, onChange, placeholder, required }) {
  const { t } = useLanguage();
  const [shown, setShown] = useState(false);
  return (
    <div className="auth-password-wrap">
      <input
        id={id}
        className="auth-input"
        type={shown ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="new-password"
        minLength={8}
        required={required}
      />
      <button type="button" className="auth-password-toggle" aria-pressed={shown} onClick={() => setShown((s) => !s)}>
        {shown ? t('Hide') : t('Show')}
      </button>
    </div>
  );
}

function StaffForm({ accountId, account, onSaved, onCancel }) {
  const { t } = useLanguage();
  const editing = Boolean(account);
  const [form, setForm] = useState(editing
    ? { name: account.name, username: account.username, password: '', phone: account.phone.replace(/^\+91/, '') }
    : emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (value) => { setForm((prev) => ({ ...prev, [key]: value })); setError(''); };
  const prefix = editing ? `staff-edit-${account.id}` : 'staff-new';

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!editing && form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (editing && form.password && form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setSaving(true);
    try {
      const body = { name: form.name, username: form.username, phone: form.phone };
      if (form.password) body.password = form.password;
      const saved = await api(editing ? `/manage/staff/${account.id}` : '/manage/staff', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'X-Account-Id': accountId },
        body,
      });
      if (!editing) setForm(emptyForm);
      onSaved(saved, editing ? 'Saved.' : 'Staff account created.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="staff-team-form" onSubmit={submit} noValidate>
      <label className="auth-label" htmlFor={`${prefix}-name`}>{t('Full Name')}</label>
      <input id={`${prefix}-name`} className="auth-input" value={form.name} onChange={(e) => set('name')(e.target.value)} autoComplete="off" required />

      <label className="auth-label" htmlFor={`${prefix}-username`}>{t('Username')}</label>
      <input id={`${prefix}-username`} className="auth-input" value={form.username} onChange={(e) => set('username')(e.target.value.toLowerCase())}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" placeholder="e.g. ramesh" required />

      <label className="auth-label" htmlFor={`${prefix}-password`}>{editing ? t('New password (leave empty to keep)') : t('Password')}</label>
      <PasswordInput id={`${prefix}-password`} value={form.password} onChange={set('password')} required={!editing}
        placeholder={t('At least 8 characters')} />

      <label className="auth-label" htmlFor={`${prefix}-phone`}>{t('Mobile number (optional, for WhatsApp code login)')}</label>
      <input id={`${prefix}-phone`} className="auth-input" type="tel" inputMode="numeric" value={form.phone}
        onChange={(e) => set('phone')(e.target.value.replace(/[^\d]/g, '').slice(-10))} placeholder={t('10-digit mobile number')} autoComplete="off" />

      {error && <p className="staff-team-error" role="alert">{t(error)}</p>}
      <div className="staff-team-form-actions">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? t('Saving…') : editing ? t('Save changes') : t('Create staff account')}
        </button>
        {onCancel && <button type="button" className="drawer-mini-btn" onClick={onCancel}>{t('Cancel')}</button>}
      </div>
    </form>
  );
}

function AccountCard({ account, accountId, isSelf, onSaved }) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isStaff = account.role === 'staff';

  async function setDisabled(disabled) {
    setBusy(true);
    setError('');
    try {
      const saved = await api(`/manage/staff/${account.id}`, { method: 'PATCH', headers: { 'X-Account-Id': accountId }, body: { disabled } });
      setConfirming(false);
      onSaved(saved, disabled ? 'Staff access switched off.' : 'Staff access switched on.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`staff-team-account${account.disabled ? ' is-disabled' : ''}`}>
      <div className="staff-team-account-head">
        <strong>{account.name}</strong>
        <span className="staff-status-pill" data-status={account.role}>{account.role === 'admin' ? t('Admin') : t('Staff')}</span>
        <span className="staff-status-pill" data-status={account.disabled ? 'disabled' : 'active'}>{account.disabled ? t('Disabled') : t('Active')}</span>
        {isSelf && <span className="staff-team-you">{t('You')}</span>}
      </div>
      <dl className="staff-team-meta">
        {account.username && <div><dt>{t('Username')}</dt><dd>{account.username}</dd></div>}
        {account.phone && <div><dt>{t('Mobile')}</dt><dd>{account.phone}</dd></div>}
        <div><dt>{t('Last login')}</dt><dd>{account.lastLoginAt ? when.format(new Date(account.lastLoginAt)) : t('Never')}</dd></div>
      </dl>
      {isStaff && !editing && (
        <div className="staff-team-actions">
          <button type="button" className="drawer-mini-btn" onClick={() => { setEditing(true); setConfirming(false); }}>{t('Edit / reset password')}</button>
          {account.disabled ? (
            <button type="button" className="drawer-mini-btn" disabled={busy} onClick={() => setDisabled(false)}>{t('Enable access')}</button>
          ) : confirming ? (
            <span className="staff-team-confirm">
              {t('Switch off access?')}
              <button type="button" className="drawer-mini-btn staff-team-danger" disabled={busy} onClick={() => setDisabled(true)}>{t('Yes, disable')}</button>
              <button type="button" className="drawer-mini-btn" onClick={() => setConfirming(false)}>{t('No')}</button>
            </span>
          ) : (
            <button type="button" className="drawer-mini-btn staff-team-danger" onClick={() => setConfirming(true)}>{t('Disable access')}</button>
          )}
        </div>
      )}
      {!isStaff && <p className="staff-team-note">{t('Admin accounts are changed with the admin helper on the office PC.')}</p>}
      {error && <p className="staff-team-error" role="alert">{t(error)}</p>}
      {editing && (
        <StaffForm accountId={accountId} account={account} onCancel={() => setEditing(false)}
          onSaved={(saved, notice) => { setEditing(false); onSaved(saved, notice); }} />
      )}
    </article>
  );
}

export default function StaffTeamPage() {
  const { t } = useLanguage();
  const { user, sessionLoading, openAuthModal } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isAdmin) return undefined;
    const controller = new AbortController();
    setLoading(true);
    api('/manage/staff', { signal: controller.signal, headers: { 'X-Account-Id': user.id } })
      .then((list) => { if (!controller.signal.aborted) { setAccounts(list); setLoading(false); } })
      .catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setLoading(false); } });
    return () => controller.abort();
  }, [isAdmin, user?.id]);

  function handleSaved(saved, message) {
    setAccounts((previous) => (previous.some((a) => a.id === saved.id)
      ? previous.map((a) => (a.id === saved.id ? saved : a))
      : [...previous, saved]));
    setNotice(`${saved.name}: ${t(message)}`);
  }

  return (
    <>
      <Header workspace />
      <main className="staff-inquiries staff-team">
        <div className="staff-queue-heading">
          <a href="/" className="drawer-mini-btn staff-back" aria-label={t('Back to storefront')} title={t('Back to storefront')}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5m7-7-7 7 7 7" />
            </svg>
          </a>
          <h1>{t('Staff accounts')}</h1>
        </div>
        {sessionLoading ? <p role="status">{t('Checking your session…')}</p> : !isAdmin ? (
          <div className="staff-queue-empty">
            <p>{t('Admin access required.')}</p>
            {!user && <button type="button" className="btn btn-primary" onClick={openAuthModal}>{t('Sign in')}</button>}
          </div>
        ) : (
          <div className="staff-team-layout">
            <section className="staff-team-panel" aria-labelledby="staff-team-add">
              <h2 id="staff-team-add">{t('Add staff')}</h2>
              <p className="staff-team-note">{t('Staff sign in with this username and password: menu → Account login → Staff login (username).')}</p>
              <StaffForm accountId={user.id} onSaved={handleSaved} />
            </section>
            <section className="staff-team-panel" aria-labelledby="staff-team-list" aria-busy={loading}>
              <h2 id="staff-team-list">{t('Team')}</h2>
              {notice && <p className="staff-queue-notice" role="status">{notice}</p>}
              {loading && <p className="staff-queue-notice" role="status">{t('Loading…')}</p>}
              {error && <p className="staff-team-error" role="alert">{t(error)}</p>}
              {!loading && !error && accounts.length === 0 && <p className="staff-queue-empty">{t('No staff accounts yet.')}</p>}
              {accounts.map((account) => (
                <AccountCard key={account.id} account={account} accountId={user.id} isSelf={account.id === user.id} onSaved={handleSaved} />
              ))}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
