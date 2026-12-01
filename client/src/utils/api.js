export async function api(path, options = {}) {
  const { body, headers, withHeaders = false, ...request } = options;
  const canUseCatalogueSnapshot = (!request.method || request.method === 'GET') &&
    /^\/products(?:\?[^#]*|\/[^/?#]+(?:\?[^#]*)?)?$/.test(path);
  const useCatalogueSnapshot = async () => {
    const { readCatalogueSnapshot } = await import('../data/catalogueSnapshot.js');
    request.signal?.throwIfAborted();
    return readCatalogueSnapshot(path, withHeaders);
  };
  const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api${path}`, {
    credentials: 'include',
    ...request,
    headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch((error) => {
    if (!canUseCatalogueSnapshot || request.signal?.aborted) throw error;
    return null;
  });
  if (!response) return useCatalogueSnapshot();
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (canUseCatalogueSnapshot && (
    [502, 503, 504].includes(response.status) ||
    (!data && (response.ok || response.status === 404))
  )) return useCatalogueSnapshot();
  if (!response.ok || !data) {
    const error = new Error(data?.message || 'The service is unavailable. Please try again.');
    error.status = response.status;
    throw error;
  }
  return withHeaders ? { data, headers: response.headers } : data;
}
