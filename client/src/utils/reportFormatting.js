export const BUDGET_LABELS = {
  below_75k: 'Below ₹75,000',
  '75k_125k': '₹75,000 – ₹1,25,000',
  '125k_175k': '₹1,25,000 – ₹1,75,000',
  '175k_225k': '₹1,75,000 – ₹2,25,000',
  above_225k: 'Above ₹2,25,000',
};

export const SESSION_METRICS = [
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

const SOURCE_LABELS = {
  direct: 'Direct',
  unknown: 'Unknown',
  'www.google.com': 'Google',
  'google.com': 'Google',
  'www.google.co.in': 'Google India',
  'google.co.in': 'Google India',
  'com.google.android.googlequicksearchbox': 'Google App (Android)',
  'l.wl.co': 'WhatsApp Link',
  'youtube.com': 'YouTube',
  'www.youtube.com': 'YouTube',
  'm.youtube.com': 'YouTube (Mobile)',
  'chatgpt.com': 'ChatGPT',
  'www.instagram.com': 'Instagram',
  'instagram.com': 'Instagram',
  'l.instagram.com': 'Instagram',
  'www.facebook.com': 'Facebook',
  'm.facebook.com': 'Facebook (Mobile)',
  'facebook.com': 'Facebook',
  'l.facebook.com': 'Facebook',
  'trends.glance.com': 'Glance Trends',
  'www.bing.com': 'Bing',
  'bing.com': 'Bing',
  'duckduckgo.com': 'DuckDuckGo',
  't.co': 'X (Twitter)',
  'www.linkedin.com': 'LinkedIn',
  'linkedin.com': 'LinkedIn',
  'lnkd.in': 'LinkedIn',
};

export function formatSourceLabel(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return { label: 'Unknown', raw: '' };
  const lower = value.toLowerCase();
  if (SOURCE_LABELS[lower]) return { label: SOURCE_LABELS[lower], raw: value };
  const cleaned = value.replace(/^www\./i, '');
  return { label: cleaned, raw: value };
}

export function formatBusinessType(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return '';
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatBudgetRange(raw) {
  if (!raw) return '';
  return BUDGET_LABELS[raw] || String(raw);
}

export function computeSessionTotals(sources = []) {
  const totals = Object.fromEntries(SESSION_METRICS.map(([key]) => [key, 0]));
  for (const row of sources) {
    for (const [key] of SESSION_METRICS) {
      totals[key] += Number(row[key]) || 0;
    }
  }
  totals.bounceRate = totals.visits > 0 ? totals.bounced / totals.visits : null;
  return totals;
}

export function hasNonEmptyColumn(rows, key) {
  return rows.some((row) => {
    const val = row?.[key];
    return val !== null && val !== undefined && String(val).trim() !== '';
  });
}
