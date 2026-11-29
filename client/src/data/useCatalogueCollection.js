import { useEffect, useState } from 'react';
import { api } from '../utils/api';

export function useCatalogueCollection(collection) {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api(`/products?${new URLSearchParams({ collection, limit: 100 })}`, { signal: controller.signal })
      .then((items) => { if (!controller.signal.aborted) setProducts(items); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [collection]);
  return { products, error };
}
