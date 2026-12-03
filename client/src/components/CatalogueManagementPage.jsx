import { useLanguage } from '../i18n/LanguageProvider.js';
import React, { useEffect, useRef, useState } from 'react';
import Header from './Header';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const BASE = '/manage/catalogue';
const TABS = { products: 'Products', brands: 'Brands', categories: 'Categories', vendors: 'Vendors' };
const AUDIENCES = [{ id: 'men', name: 'Men' }, { id: 'women', name: 'Women' }, { id: 'kids', name: 'Kids' }];
const PRODUCT_TEXT = {
  title: 'Product title', artNo: 'Article number', img: 'Main image URL', rate: 'Price (INR)', rateMax: 'Maximum price (INR)',
  comp: 'Composition', gauge: 'Gauge', moq: 'Minimum order', lead: 'Lead time', size: 'Size range',
  pcsInSet: 'Pieces per set', colour: 'Colour', fabric: 'Fabric', season: 'Season', weather: 'Weather', desc: 'Description',
};
const PLACEMENTS = { homepageRank: 'Homepage rank', trendingRank: 'Trending rank', hotDealRank: 'Hot deal rank', cutoutPrice: 'Comparison price (INR)' };

function Choices({ name, label, items = [], value = '', required = false, onChange }) {
  const { t } = useLanguage();
  return (
    <label>{label}
      <select name={name} required={required} defaultValue={value} onChange={onChange}>
        <option value="">{required ? t("Select") : t("Keep existing or none")}</option>
        {items.map((item) => <option key={item._id || item.id} value={item._id || item.id}>{item.label || item.name}</option>)}
      </select>
    </label>
  );
}

function EntityForm({ type, item, admin, options, save }) {
  const { t } = useLanguage();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [brandId, setBrandId] = useState('');
  const [audience, setAudience] = useState('');
  const lock = useRef(false);
  const creating = !item;
  const isProduct = type === 'products';

  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    for (const key of ['vendorId', 'brandId', 'parentId', 'categoryId']) {
      if (data[key] === '') delete data[key];
    }
    if (isProduct) {
      for (const field of ['rate', 'rateMax']) if (data[field] === '') delete data[field];
      for (const field of ['sizes', 'images']) data[field] = data[field].split('\n').map((line) => line.trim()).filter(Boolean);
      if (admin) for (const field of Object.keys(PLACEMENTS)) {
        if (data[field] === '') delete data[field];
        else data[field] = Number(data[field]);
      }
    }
    lock.current = true;
    setSaving(true);
    setError('');
    try {
      await save(data);
      if (creating) {
        form.reset();
        setBrandId('');
        setAudience('');
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="management-form" onSubmit={submit}>
      {isProduct ? (
        <>
          <Choices name="categoryId" label="Catalogue category" items={options.categories} value={item?.categoryId} required={creating} />
          {Object.entries(PRODUCT_TEXT).map(([field, label]) => (
            <label key={field}>{t(label)}
              {field === 'desc' ? <textarea name={field} defaultValue={item?.[field]} /> :
                <input name={field} defaultValue={item?.[field]} required={field === 'title'} />}
            </label>
          ))}
          <label>{t("Sizes, one per line")}<textarea name="sizes" defaultValue={item?.sizes?.join('\n')} /></label>
          <label>{t("Additional image URLs, one per line")}<textarea name="images" defaultValue={item?.images?.join('\n')} /></label>
          {admin && Object.entries(PLACEMENTS).map(([field, label]) => (
            <label key={field}>{t(label)}<input name={field} type="number" min="0" step="any" defaultValue={item?.[field]} /></label>
          ))}
        </>
      ) : (
        <>
          {creating && <label>{t("Name")}<input name="name" required maxLength={120} /></label>}
          {creating && admin && type === 'brands' && <Choices name="vendorId" label="Vendor" items={options.vendors} required />}
          {creating && type === 'categories' && (
            <>
              <Choices name="brandId" label="Brand" items={options.brands} required onChange={(event) => setBrandId(event.target.value)} />
              <Choices name="audience" label="Audience" items={AUDIENCES} required onChange={(event) => setAudience(event.target.value)} />
              <Choices key={`${brandId}:${audience}`} name="parentId" label="Parent category" items={options.categories.filter((category) => category.brandId === brandId && category.audience === audience)} />
            </>
          )}
          <label>{t("Description")}<textarea name="description" maxLength={2000} defaultValue={item?.description} /></label>
        </>
      )}
      <button className="btn btn-primary" disabled={saving}>{creating ? t("Create") : t("Save changes")}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function AssignVendor({ accountId, vendors }) {
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form className="management-form" onSubmit={async (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setBusy(true);
      setMessage('');
      try {
        await api(`${BASE}/vendors/${data.get('vendorId')}/account`, {
          method: 'PUT', headers: { 'X-Account-Id': accountId }, body: { phone: data.get('phone').trim() },
        });
        setMessage('Vendor account linked.');
      } catch (error) {
        setMessage(error.message);
      } finally {
        setBusy(false);
      }
    }}>
      <Choices name="vendorId" label="Vendor" items={vendors} required />
      <label>{t("Verified vendor phone")}<input name="phone" type="tel" placeholder="+91" required /></label>
      <button className="btn btn-primary" disabled={busy}>{t("Link vendor account")}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

function ManagementList({ user, type, options, refreshOptions }) {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [cursor, setCursor] = useState('');
  const [nextCursor, setNextCursor] = useState(null);
  const [filter, setFilter] = useState('');
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const headers = { 'X-Account-Id': user.id };
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (filter) params.set('q', filter);
    if (cursor) params.set('before', cursor);
    api(`${BASE}/${type}?${params}`, { headers: { 'X-Account-Id': user.id }, signal: controller.signal })
      .then(({ items, nextCursor }) => {
        if (controller.signal.aborted) return;
        setRows((previous) => cursor ? [...previous, ...items] : items);
        setNextCursor(nextCursor);
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [type, user.id, filter, cursor, reload]);

  function loadFirstPage() {
    setCursor('');
    setError('');
    setLoading(true);
    setReload((value) => value + 1);
  }

  async function save(data, item) {
    const key = type === 'products' ? item?.id : item?._id;
    const updated = await api(`${BASE}/${type}${key ? `/${encodeURIComponent(key)}` : ''}`, {
      method: key ? 'PATCH' : 'POST', headers, body: data,
    });
    setNotice(key ? 'Changes saved.' : 'Record created.');
    if (key) setRows((previous) => previous.map((row) => row._id === updated._id ? updated : row));
    else {
      loadFirstPage();
      if (type !== 'products') refreshOptions();
    }
  }

  async function remove(item) {
    const key = type === 'products' ? item?.id : item?._id;
    if (!key || !window.confirm(`Delete "${item.title || item.name}"?`)) return;
    setError('');
    try {
      await api(`${BASE}/${type}/${encodeURIComponent(key)}`, { method: 'DELETE', headers });
      setRows((previous) => previous.filter((row) => row._id !== item._id));
      setNotice('Record deleted.');
      if (type !== 'products') refreshOptions();
    } catch (failure) {
      setError(failure.message);
    }
  }

  const admin = user.role === 'admin';
  return (
    <section className="staff-queue" aria-label={TABS[type]} aria-busy={loading}>
      <div className="staff-queue-toolbar"><h2>{TABS[type]}</h2></div>
      {type === 'products' && (
        <form className="management-search" onSubmit={(event) => {
          event.preventDefault();
          setFilter(new FormData(event.currentTarget).get('q').trim());
          loadFirstPage();
        }}>
          <input name="q" aria-label={t("Find products")} placeholder={t("Product title, brand or article number")} maxLength={120} />
          <button className="drawer-mini-btn">{t("Search")}</button>
        </form>
      )}
      <details className="staff-inquiry-card management-card">
        <summary>{t("Create")} {type === 'categories' ? t("category") : type.slice(0, -1)}</summary>
        <EntityForm type={type} admin={admin} options={options} save={(data) => save(data)} />
      </details>
      {type === 'vendors' && <details className="staff-inquiry-card management-card">
        <summary>{t("Link a vendor account")}</summary><AssignVendor accountId={user.id} vendors={options.vendors} />
      </details>}
      {(loading || notice) && <p className="staff-queue-notice" role="status">{loading ? t("Loading catalogue records…") : notice}</p>}
      {error && <p role="alert">{error} <button className="drawer-mini-btn" onClick={loadFirstPage}>{t("Retry")}</button></p>}
      {!loading && !error && !rows.length && <p className="staff-queue-empty">{t("No")} {type} {t("found.")}</p>}
      {rows.map((item) => (
        <details key={item._id} className="staff-inquiry-card management-card">
          <summary>{item.title || item.name}{item.brand && <small>{item.brand} · {item.artNo || item.id}</small>}</summary>
          <EntityForm key={item.updatedAt} type={type} item={item} admin={admin} options={options} save={(data) => save(data, item)} />
          {admin && (
            <button
              type="button"
              className="drawer-mini-btn"
              style={{ marginTop: 8, color: '#a32020', borderColor: 'rgba(163, 32, 32, 0.35)' }}
              onClick={() => remove(item)}
            >
              {t("Delete")}
            </button>
          )}
        </details>
      ))}
      {!loading && nextCursor && <button className="drawer-mini-btn" onClick={() => { setLoading(true); setCursor(nextCursor); }}>{t("Load more")}</button>}
    </section>
  );
}

function CatalogueManager({ user }) {
  const { t } = useLanguage();
  const [type, setType] = useState('products');
  const [revision, setRevision] = useState(0);
  const [options, setOptions] = useState({ brands: [], categories: [], vendors: [] });
  const [error, setError] = useState('');
  const admin = user.role === 'admin';
  const refreshOptions = () => setRevision((value) => value + 1);
  useEffect(() => {
    const controller = new AbortController();
    async function loadAll(resource) {
      const items = [];
      let before;
      do {
        const page = await api(`${BASE}/${resource}${before ? `?before=${encodeURIComponent(before)}` : ''}`, {
          headers: { 'X-Account-Id': user.id }, signal: controller.signal,
        });
        items.push(...page.items);
        before = page.nextCursor;
      } while (before);
      return items;
    }
    Promise.all([loadAll('brands'), loadAll('categories'), admin ? loadAll('vendors') : []])
      .then(([brands, categories, vendors]) => {
        if (controller.signal.aborted) return;
        const byBrand = new Map(brands.map((brand) => [brand._id, brand.name]));
        setOptions({
          brands, vendors,
          categories: categories.map((entry) => ({
            ...entry, label: `${byBrand.get(entry.brandId) || 'Brand'} · ${entry.audience} · ${entry.name}`,
          })),
        });
        setError('');
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [user.id, admin, revision]);

  if (!admin && !user.vendorId) return <p className="staff-queue-empty">{t("Your vendor account has no catalogue assigned.")}</p>;
  return (
    <div className="staff-queue-layout">
      <nav className="staff-status-filter" aria-label={t("Catalogue management")}>
        {Object.entries(TABS).filter(([key]) => admin || key !== 'vendors').map(([key, label]) => (
          <button key={key} aria-pressed={type === key} onClick={() => setType(key)}>{t(label)}</button>
        ))}
      </nav>
      <div>
        {error && <p role="alert">{error} <button className="drawer-mini-btn" onClick={refreshOptions}>{t("Retry")}</button></p>}
        <ManagementList key={type} user={user} type={type} options={options} refreshOptions={refreshOptions} />
      </div>
    </div>
  );
}

export default function CatalogueManagementPage() {
  const { t } = useLanguage();
  const { user, sessionLoading, openAuthModal } = useAuth();
  return (
    <>
      <Header workspace />
      <main className="staff-inquiries catalogue-management">
        <h1>{t("Manage catalogue")}</h1>
        {sessionLoading ? <p role="status">{t("Checking your session…")}</p> : !user ? (
          <div className="staff-queue-empty"><button type="button" className="btn btn-primary" onClick={openAuthModal}>{t("Sign in")}</button></div>
        ) : ['vendor', 'admin'].includes(user.role) ? <CatalogueManager key={user.id} user={user} /> :
          <p className="staff-queue-empty">{t("Vendor or admin access required.")}</p>}
      </main>
    </>
  );
}
