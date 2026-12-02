export async function api(path, options = {}) {
  const { body, headers, withHeaders = false, ...request } = options;
  const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api${path}`, {
    credentials: 'include',
    ...request,
    headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message || 'The service is unavailable. Please try again.');
    error.status = response.status;
    throw error;
  }
  return withHeaders ? { data, headers: response.headers } : data;
}
