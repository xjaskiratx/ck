import { useEffect, useState } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export function useCatalogueCollection(collection) {
  const accountId = useAuth().user?.id;
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api(`/products?${new URLSearchParams({ collection, limit: 100 })}`, { signal: controller.signal })
      .then((products) => { if (!controller.signal.aborted) setResult({ accountId, products }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ accountId, error: true }); });
    return () => controller.abort();
  }, [collection, accountId]);
  return result?.accountId === accountId && result ? { products: result.products || [], error: Boolean(result.error) } : { products: [], error: false };
}
