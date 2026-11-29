import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../utils/api';

function readGuestItems(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key));
    return Array.isArray(items) ? items.filter((item) => typeof item?.id === 'string' && item.id) : [];
  } catch {
    return [];
  }
}

export function useSavedItems(kind, key, accountId) {
  const [guest, setGuest] = useState(() => readGuestItems(key));
  const [account, setAccount] = useState(null);
  const [reload, setReload] = useState(0);
  const guestRef = useRef(guest);
  const sessionRef = useRef(null);
  const isCart = kind === 'cart';
  const path = `/${kind}`;

  const saveGuest = useCallback((items) => {
    guestRef.current = items;
    setGuest(items);
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Keep guest items available in this tab if storage is unavailable.
    }
  }, [key]);

  useEffect(() => {
    if (!accountId) {
      setAccount(null);
      return;
    }
    const controller = new AbortController();
    const request = (url, options) => api(url, {
      ...options,
      signal: controller.signal,
      headers: { 'X-Account-Id': accountId },
    });
    const session = { accountId, items: null, request };
    sessionRef.current = session;
    setAccount({ accountId, items: [], loading: true, error: '' });

    session.queue = (async () => {
      const failed = [];
      for (const item of guestRef.current) {
        if (controller.signal.aborted) return;
        try {
          await request(`${path}/${encodeURIComponent(item.id)}`, {
            method: 'PUT',
            body: isCart ? { quantity: item.quantity, merge: true } : undefined,
          });
        } catch (error) {
          if (controller.signal.aborted) return;
          if (error.status !== 404) failed.push(item);
        }
      }
      if (controller.signal.aborted) return;
      saveGuest(failed);
      session.items = await request(`${path}?include=product`);
      if (!controller.signal.aborted) {
        setAccount({
          accountId, items: session.items, loading: false,
          error: failed.length ? 'Some guest items could not be synced. Try again.' : '',
        });
      }
    })().catch(() => {
      if (!controller.signal.aborted) {
        setAccount({ accountId, items: [], loading: false, error: 'Could not load your saved items. Try again.' });
      }
    });

    return () => {
      controller.abort();
      sessionRef.current = null;
    };
  }, [accountId, isCart, path, reload, saveGuest]);

  const change = (id, transform) => {
    if (!accountId) {
      saveGuest(transform(guestRef.current));
      return;
    }
    const session = sessionRef.current;
    if (session?.accountId !== accountId) return;
    session.queue = session.queue.then(async () => {
      if (sessionRef.current !== session || !session.items) return;
      const items = transform(session.items);
      const current = items.find((item) => item.id === id);
      if (current === session.items.find((item) => item.id === id)) return;
      try {
        await session.request(`${path}/${encodeURIComponent(id)}`, {
          method: current ? 'PUT' : 'DELETE',
          body: current && isCart ? { quantity: current.quantity } : undefined,
        });
        if (sessionRef.current !== session) return;
        session.items = items;
        setAccount((previous) => ({ ...previous, items }));
      } catch {
        if (sessionRef.current === session) {
          setAccount((previous) => ({ ...previous, error: 'Could not save that change. Try again.' }));
        }
      }
    });
  };

  const active = account?.accountId === accountId ? account : null;
  return {
    items: accountId ? active?.items || [] : guest,
    loading: Boolean(accountId && (!active || active.loading)),
    error: active?.error,
    retry: () => setReload((value) => value + 1),
    change,
  };
}
