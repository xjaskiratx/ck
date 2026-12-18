// Builds the website assistant's knowledge file from the WhatsApp bots' training data.
//
//   node scripts/importBotKnowledge.js
//
// Input  (copies from VPS "miles", newest set is C:\bot3006):
//   data/bot-knowledge/source/training.json      548 question/answer rows + 717 vocab words
//   data/bot-knowledge/source/auto_replies.json   59 keyword rules
// Output:
//   data/bot-knowledge/knowledge.json             web-ready rows, rules and vocab
//
// To refresh after the bots' training changes:
//   scp miles:C:/bot3006/training.json miles:C:/bot3006/auto_replies.json data/bot-knowledge/source/
//   node scripts/importBotKnowledge.js
//
// Web adaptation (WhatsApp → website):
//   - Old site links (www.chamanknit.in, catelog.chamanknit.in) → chamanknit.com/catalogue.
//   - WhatsApp number menus ("*1* — KIDS") and typed commands ("*designs* likh dijiye")
//     become buttons (Men / Women / Kids catalogue, or Catalogue).
//   - Left out: bank account details (not shown on a public website), old-site password/login
//     answers (the site uses OTP), and the bots' own greetings (the website has its own).
//   - FACT_OVERRIDES fix bot answers that contradict the owner-approved website facts, and every
//     form of the shop address becomes the postal address (ADDRESS).

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, '..', 'data', 'bot-knowledge');

// Website facts (Dec 2026 wording doc) win over older bot wording.
const FACT_OVERRIDES = [
  ['(2000 se)', '(1985 se)'],
  ['49+ years', '40+ years'],
  ['49+ saal', '40+ saal'],
  ['10,000 wholesalers', '12,700 wholesalers'],
  ['10,700+ wholesalers', '12,700+ wholesalers'],
  ['10,700 wholesalers', '12,700 wholesalers'],
];

// The bots write the address several ways ("Police Station Div No 4", "Divison", short forms); the website
// shows the postal address Chaman Knit gave on 18-Dec-2026. The pattern also matches the new address, so a
// second run changes nothing.
const ADDRESS = 'B III 316, Near Daresi Ground, Purana Bazar, Ludhiana, Punjab - 141008';
// The Google-rating answer has the old registered form instead.
const OLD_ADDRESS_ROAD = '316, Daresi Road, Street No. 4, near Police Station Div 4, Ludhiana — 141008';
const OLD_ADDRESS = /(?:B III 316, )?Near Daresi Ground, (?:Police station Div(?:ision|ison)?\.? No\.? 4, )?Purana bazar, Ludhiana(?:, Punjab(?: - 141008)?)?/gi;

const CATALOGUE = 'chamanknit.com/catalogue';
const SECTION_LINKS = [
  { label: 'Gents', labelHi: 'पुरुष', href: '/catalogue?category=men' },
  { label: 'Ladies', labelHi: 'महिला', href: '/catalogue?category=women' },
  { label: 'Kids', labelHi: 'बच्चे', href: '/catalogue?category=kids' },
];
const CATALOGUE_LINK = [{ label: 'Open catalogue', labelHi: 'कैटलॉग देखें', href: '/catalogue' }];

const MENU_LINE = /^\s*\*?\d{1,2}\*?\s*[—–-]\s*\S/;
const MENU_PROMPT = /(neeche se number|number chun|number likh|bataiye kis ke liye|kis ke liye chahiye)/i;
const COMMAND_LINE = /(\*(?:design|designs|catalog|catalogue|photo|photos)\*\s*(?:ya\s*\*?\w+\*?\s*)?(?:likh|likhein|likhiye|likh dijiye))|((?:likh dijiye|likhein)\b.*\b(?:photo|photos|design|designs)\b)/i;

function adapt(text) {
  let s = String(text || '').replace(/\r/g, '');
  for (const [from, to] of FACT_OVERRIDES) s = s.split(from).join(to);
  s = s.replace(OLD_ADDRESS, ADDRESS).split(OLD_ADDRESS_ROAD).join(ADDRESS);
  s = s
    .replace(/\*?(?:https?:\/\/)?(?:www\.)?catelog\.chamanknit\.in\/?\*?/gi, CATALOGUE)
    .replace(/\*?(?:https?:\/\/)?www\.chamanknit\.in\/?\*?/gi, CATALOGUE);
  let hadMenu = false;
  let hadCommand = false;
  const kept = [];
  for (const line of s.split('\n')) {
    if (MENU_LINE.test(line) || MENU_PROMPT.test(line)) { hadMenu = true; continue; }
    if (COMMAND_LINE.test(line)) { hadCommand = true; continue; }
    kept.push(line);
  }
  let out = kept.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '').trim()
    // "yahin" (right here) means WhatsApp in the bot; on the website it would mislead.
    .replace(/yahin\s+WhatsApp\s+par/gi, 'WhatsApp par');
  // The bot can promise a call-back because it knows the customer's number; the website does not.
  const promisesCallback = /(note kar liya|aapse baat kar|thodi der me|call back|callback)/i.test(out);
  if (promisesCallback) out += '\n\n💬 Turant baat ke liye WhatsApp par message kijiye 👇';
  const sendsPhotos = /(photos?\s+bhej|bhej (deta|dete|denge|dunga))/i.test(out);
  const links = hadMenu ? SECTION_LINKS : (hadCommand || out.includes(CATALOGUE)) ? CATALOGUE_LINK : [];
  return { text: out, links, whatsapp: promisesCallback || sendsPhotos || /whats\s*app/i.test(out) };
}

const isBankDetails = (s) => /\b(a\/c\s*no|account\s*no|ifsc)\b/i.test(s);
const isOldLogin = (rule) => /account/i.test(rule.section || '') || (rule.if_contains || []).some((k) => /password|forgot/i.test(k));
const isGreeting = (rule) => /greeting/i.test(rule.section || '') || /\{greeting\}/.test(rule.reply || '');

const training = JSON.parse(await readFile(join(dir, 'source', 'training.json'), 'utf8'));
const autoReplies = JSON.parse(await readFile(join(dir, 'source', 'auto_replies.json'), 'utf8'));

const skipped = { bank: 0, login: 0, greeting: 0, empty: 0 };
const rows = [];
for (const r of training.rows || []) {
  const q = String(r.q || '').trim();
  const a = String(r.a || '').trim();
  if (!q || !a) { skipped.empty++; continue; }
  if (isBankDetails(a)) { skipped.bank++; continue; }
  const web = adapt(a);
  if (!web.text) { skipped.empty++; continue; }
  rows.push({ q, a: web.text, links: web.links, whatsapp: web.whatsapp });
}

const rules = [];
for (const rule of autoReplies) {
  if (!rule.reply || !Array.isArray(rule.if_contains) || !rule.if_contains.length) { skipped.empty++; continue; }
  if (isBankDetails(rule.reply)) { skipped.bank++; continue; }
  if (isOldLogin(rule)) { skipped.login++; continue; }
  if (isGreeting(rule)) { skipped.greeting++; continue; }
  const web = adapt(rule.reply);
  if (!web.text) { skipped.empty++; continue; }
  rules.push({
    section: rule.section || '',
    match: String(rule.match || 'contains'),
    priority: parseInt(rule.priority, 10) || 1,
    if_contains: rule.if_contains.map((k) => String(k || '').trim().toLowerCase()).filter(Boolean),
    unless: Array.isArray(rule.unless) ? rule.unless : [],
    faq_q: rule.faq_q || '',
    photos: Boolean(rule.send_folder),
    reply: web.text,
    links: web.links,
    whatsapp: web.whatsapp,
  });
}

const knowledge = {
  _about: 'Generated by server/scripts/importBotKnowledge.js from the WhatsApp bots (VPS miles, C:\\bot3006). Do not edit by hand.',
  generatedAt: new Date().toISOString(),
  vocab: (training.vocab || []).filter((v) => v && v.word && v.means),
  catalogSite: CATALOGUE,
  fallback: adapt(training.fallback?.text || '').text,
  rows,
  rules,
};
await writeFile(join(dir, 'knowledge.json'), JSON.stringify(knowledge, null, 1) + '\n');
console.log(`knowledge.json: ${rows.length} rows, ${rules.length} rules, ${knowledge.vocab.length} vocab words. Skipped: ${JSON.stringify(skipped)}`);
