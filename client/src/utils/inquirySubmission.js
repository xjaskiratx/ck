export async function inquirySubmissionKey(accountId, body, cache) {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
    .map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const storageKey = `ck_inquiry_submission:${accountId}`;
  let stored;
  try {
    stored = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    // The per-drawer cache still covers retries if browser storage is blocked.
  }
  const existing = [cache.current, stored].find((entry) =>
    entry?.accountId === accountId && entry.fingerprint === fingerprint
  );
  if (existing) return existing.key;

  const entry = { accountId, fingerprint, key: crypto.randomUUID() };
  cache.current = entry;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(entry));
  } catch {
    // Continue with the in-memory submission key.
  }
  return entry.key;
}
