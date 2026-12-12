// Answers website chat questions from the WhatsApp bots' own training data, without AI.
//
// This is a port of the matching in the bots' baileys_server.js (VPS miles, C:\bot3006), so the
// website answers the same way the WhatsApp bot does:
//   1. category answer  — "gents pullover rate", "ladies kurti brands", "kids jacket size"
//   2. direct answer    — the message's important words match a training question (≥70%)
//   3. keyword rule     — auto-reply triggers (exact / word / smart-with-typos), priority-weighted
// Data comes from data/bot-knowledge/knowledge.json (built by scripts/importBotKnowledge.js).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'bot-knowledge', 'knowledge.json');
let K = { vocab: [], rows: [], rules: [], catalogSite: 'chamanknit.com/catalogue' };
try {
  K = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  console.warn(`botKnowledge: ${file} not loaded (${error.message}); answers will come from AI only.`);
}

// ---------- text helpers (same as the bot) ----------
export const catNorm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

function levDist(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_x, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

const simRatio = (a, b) => 1 - levDist(a, b) / (Math.max(a.length, b.length) || 1);

// customer's word -> our word ("kimat" -> "range", "less" -> "discount")
function trainVocab(text) {
  let t = ` ${String(text || '').toLowerCase()} `;
  for (const v of K.vocab) {
    const w = String(v.word || '').trim().toLowerCase();
    const m = String(v.means || '').trim().toLowerCase();
    if (w && m) t = t.split(` ${w} `).join(` ${m} `);
  }
  return t.trim();
}

const TRAIN_SECTIONS = {
  kids: 'Kids', kid: 'Kids', bachche: 'Kids', bacche: 'Kids', baccha: 'Kids',
  boys: 'Kids', boy: 'Kids', girls: 'Kids', girl: 'Kids', girlish: 'Kids',
  boyz: 'Kids', boyes: 'Kids', ladka: 'Kids', ladke: 'Kids', ladko: 'Kids',
  ladki: 'Kids', ladkiya: 'Kids', ladkiyan: 'Kids', ladkia: 'Kids',
  gilish: 'Kids', gillish: 'Kids', grilish: 'Kids', girlsh: 'Kids',
  girlis: 'Kids', gril: 'Kids', grils: 'Kids', girsl: 'Kids',
  gilrs: 'Kids', gils: 'Kids', gilr: 'Kids', kidz: 'Kids', kds: 'Kids',
  gents: 'Gents', gent: 'Gents', men: 'Gents', mens: 'Gents', man: 'Gents',
  aadmi: 'Gents', male: 'Gents',
  ladies: 'Ladies', lady: 'Ladies', women: 'Ladies', womens: 'Ladies',
  woman: 'Ladies', female: 'Ladies', aurat: 'Ladies',
};
const SECTION_TO_CATEGORY = { Gents: 'men', Ladies: 'women', Kids: 'kids' };
const trainSectionOf = (word) => TRAIN_SECTIONS[String(word || '').toLowerCase()] || '';

const NEG_WORDS = new Set(['nahi', 'nhi', 'nai', 'na', 'not', 'no', 'mat', 'nahin', 'nahee', 'nhii', 'nope', 'nahiin']);
// "kids wear nahi, women wear" -> Ladies
function sectionAfterNegation(text) {
  const words = String(text || '').toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim().split(' ');
  if (words.length < 2) return '';
  const hits = [];
  words.forEach((w, i) => {
    const s = trainSectionOf(w);
    if (s && (!hits.length || hits[hits.length - 1].sec !== s)) hits.push({ sec: s, i });
  });
  if (hits.length < 2) return '';
  // For each "nahi/not", refuse the nearest section: behind it first (Hindi "kids wear nahi"),
  // otherwise ahead of it (English "not kids").
  const neg = new Set();
  words.forEach((w, k) => {
    if (!NEG_WORDS.has(w)) return;
    let pick = -1;
    let best = 99;
    hits.forEach((h, i) => {
      const back = k - h.i;
      const fwd = h.i - k;
      const d = (back > 0 && back <= 3) ? back : (fwd > 0 && fwd <= 2) ? 10 + fwd : 99;
      if (d < best) { best = d; pick = i; }
    });
    if (pick >= 0 && best < 99) neg.add(pick);
  });
  if (!neg.size || neg.size === hits.length) return '';
  const wanted = hits.filter((_h, i) => !neg.has(i));
  return wanted[wanted.length - 1].sec;
}

function trainSplitSecCat(phrase) {
  const words = String(phrase || '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ');
  if (!words.length) return null;
  const sec = trainSectionOf(words[0]);
  if (!sec) return null;
  const cat = words.slice(1).join(' ').trim();
  return cat ? { sec, cat } : null;
}
const trainKeyBase = (k) => String(k || '').replace(/s$/, '');
const trainKeyVariants = (k) => { const b = trainKeyBase(k); return [k, b, `${b}s`].filter((x, i, a) => x && a.indexOf(x) === i); };
function trainLookup(map, sec, catKey) {
  for (const v of trainKeyVariants(catKey)) if (map[`${sec}|${v}`] !== undefined) return map[`${sec}|${v}`];
  return undefined;
}

const TRAIN_STOP = new Set(('what is are the a an of do does you your we our can i my me '
  + 'to in on for and or with please tell about kya hai ka ki ke ko se me mein main '
  + 'aur ya bhi ho hai hain kaun kon sa si kitna kitne bta bata batao chahiye '
  + 'available your yours their there this that').split(' '));
const trainWords = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
  .filter((w) => w.length > 2 && !TRAIN_STOP.has(w));

// ---------- index (built once) ----------
const idx = { rows: [], rangeOf: {}, brandOf: {}, sections: {}, sizeOf: {}, fabricOf: {}, colourOf: {}, secRange: {} };
function addCat(sec, cat) {
  if (!sec || !cat) return;
  idx.sections[sec] = idx.sections[sec] || [];
  const base = trainKeyBase(catNorm(cat));
  if (!idx.sections[sec].some((c) => trainKeyBase(catNorm(c)) === base)) idx.sections[sec].push(cat);
}
for (const r of K.rows) {
  const q = r.q.trim();
  const qv = trainVocab(q);
  idx.rows.push({ ...r, n: catNorm(qv), w: trainWords(qv) });
  const low = q.toLowerCase().replace(/\s*\?\s*$/, '').trim();
  let m = low.match(/^top\s+brands?\s+(?:of|for)\s+(.+)$/);
  if (m) {
    const sc = trainSplitSecCat(m[1].replace(/\s+range$/, ''));
    if (sc) { idx.brandOf[`${sc.sec}|${catNorm(sc.cat)}`] = r.a; addCat(sc.sec, sc.cat); }
    continue;
  }
  m = low.match(/^(.+?)\s+(size|sizes|fabric|quality|colour|color|colours|colors)$/);
  if (m) {
    const sc = trainSplitSecCat(m[1]);
    if (sc) {
      const key = `${sc.sec}|${catNorm(sc.cat)}`;
      if (m[2].startsWith('siz')) idx.sizeOf[key] = r.a;
      else if (m[2].startsWith('fab') || m[2].startsWith('qual')) idx.fabricOf[key] = r.a;
      else idx.colourOf[key] = r.a;
      addCat(sc.sec, sc.cat);
      continue;
    }
  }
  m = low.match(/^(.+?)\s+section\s+range$/);
  if (m) {
    const sec0 = trainSectionOf(m[1].trim());
    if (sec0) { idx.secRange[sec0] = r.a; continue; }
  }
  m = low.match(/^(.+?)\s+range$/);
  if (m) {
    const sc = trainSplitSecCat(m[1]);
    if (sc) { idx.rangeOf[`${sc.sec}|${catNorm(sc.cat)}`] = r.a; addCat(sc.sec, sc.cat); }
    continue;
  }
  m = low.match(/items?\s+(?:are\s+)?available\s+in\s+(\w+)/);
  if (m) {
    const sec = trainSectionOf(m[1]);
    if (sec) for (const c of r.a.split(/[,\n]/)) { const cc = c.trim().replace(/\.$/, ''); if (cc && cc.length < 30) addCat(sec, cc); }
  }
}

function trainFindCat(text, hintSec) {
  const t = ` ${catNorm(text)} `;
  const raw = String(text || '').toLowerCase();
  const tWords = ` ${raw.replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim()} `;
  let sec = sectionAfterNegation(raw);
  if (!sec) {
    for (const w of raw.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)) {
      const s2 = trainSectionOf(w);
      if (s2) { sec = s2; break; }
    }
  }
  let best = null;
  for (const sname of Object.keys(idx.sections)) {
    for (const cat of idx.sections[sname]) {
      const n = catNorm(cat);
      if (n.length < 3) continue;
      let hitLen = 0;
      if (t.includes(n)) hitLen = n.length;
      else {
        const n2 = n.replace(/s$/, '');
        if (n2.length >= 4 && t.includes(n2)) hitLen = n2.length;
        else if (n2.length === 3 && tWords.includes(` ${n2} `)) hitLen = n2.length;
      }
      if (hitLen && (!best || hitLen > best.len)) best = { sec: sname, cat, n, len: hitLen };
    }
  }
  if (!sec && hintSec && idx.sections[hintSec]) {
    let inHint = null;
    for (const cat of idx.sections[hintSec]) {
      const n = catNorm(cat);
      const n2 = n.replace(/s$/, '');
      if (n.length < 3) continue;
      if ((t.includes(n) || (n2.length >= 4 && t.includes(n2))) && (!inHint || n.length > inHint.n.length)) inHint = { sec: hintSec, cat, n };
    }
    if (inHint) { best = inHint; sec = hintSec; }
  }
  if (!sec && !best) return null;
  return { sec, cat: best ? best.cat : '', catKey: best ? catNorm(best.cat) : '' };
}

const catTitle = (x) => String(x || '').trim().toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
function catBullets(list, cap = 30) {
  const out = [];
  const seen = {};
  for (const c of list || []) {
    const k = catNorm(c);
    if (!k || seen[k]) continue;
    seen[k] = 1;
    out.push(`• ${catTitle(c)}`);
    if (out.length >= cap) break;
  }
  return out.join('\n');
}

const sectionLink = (sec) => ({ label: `${sec} catalogue`, labelHi: 'कैटलॉग देखें', href: `/catalogue?category=${SECTION_TO_CATEGORY[sec]}` });
const searchLink = (sec, cat) => ({
  label: sec ? `${sec} ${catTitle(cat)}` : `See ${catTitle(cat)} designs`,
  labelHi: `${catTitle(cat)} के डिज़ाइन देखें`,
  href: `/catalogue?${new URLSearchParams({ ...(sec ? { category: SECTION_TO_CATEGORY[sec] } : {}), q: cat })}`,
});

// 1. Section + category answer (rate / brands / size / fabric / colour), in the bot's format.
function categoryAnswer(text, hintSec) {
  const v = trainVocab(text);
  const hit = trainFindCat(v, hintSec);
  if (!hit) return null;
  const wantsBrand = /\bbrand/i.test(v);
  const wantsRate = /\b(range|discount)\b/i.test(v);
  const wantsSize = /\b(size|sizes|saiz)\b/i.test(v);
  const wantsFab = /\b(fabric|quality|material|cloth|kapda|gsm)\b/i.test(v);
  const wantsCol = /\b(colour|color|colours|colors|rang|rangs)\b/i.test(v);

  if (hit.sec && !hit.cat) {
    const list = catBullets(idx.sections[hit.sec]);
    const secR = String(idx.secRange[hit.sec] || '').trim();
    const rateQ = /\b(rate|rates|range|price|prices|daam|dam|keemat|kimat|cost)\b/i.test(v);
    if (rateQ && secR) {
      let t = `💰 *${hit.sec} ka rate* — ${secR}\n(article aur quality ke hisaab se)\n\n💻 Har design ka *exact rate* catalogue me likha hai 👇`;
      if (list) t += `\n\n👕 *${hit.sec}* me ye sab hai 👇\n${list}`;
      return { type: 'category', sec: hit.sec, text: t, links: [sectionLink(hit.sec)] };
    }
    // A bare section word ("gents") with no question is better served by the product search.
    if (!list || !rateQ) return null;
    return { type: 'category', sec: hit.sec, text: `*${hit.sec}* me ye sab available hai 👇\n\n${list}`, links: [sectionLink(hit.sec)] };
  }

  const inThisSection = hit.sec
    ? ((idx.sections[hit.sec] || []).some((c) => trainKeyBase(catNorm(c)) === trainKeyBase(hit.catKey))
      || trainLookup(idx.rangeOf, hit.sec, hit.catKey) !== undefined
      || trainLookup(idx.brandOf, hit.sec, hit.catKey) !== undefined)
    : true;
  if (hit.sec && !inThisSection) {
    const other = Object.keys(idx.sections).filter((s2) => s2 !== hit.sec
      && (idx.sections[s2] || []).some((c) => trainKeyBase(catNorm(c)) === trainKeyBase(hit.catKey)));
    let t = `🙏 *${hit.sec}* section me *${hit.cat}* abhi nahi hai.`;
    if (other.length) t += `\n(${other.join('/')} me ye available hai.)`;
    const list = catBullets(idx.sections[hit.sec]);
    if (list) t += `\n\n*${hit.sec}* me ye hai 👇\n${list}`;
    return { type: 'category', sec: hit.sec, text: t, links: [sectionLink(hit.sec)] };
  }

  // No Gents/Ladies/Kids in the question and the item exists in several sections ("pullover rate"):
  // show each section's rate/brands instead of guessing one.
  if (!hit.sec) {
    const secs = Object.keys(idx.sections).filter((s2) => trainLookup(idx.rangeOf, s2, hit.catKey) !== undefined
      || trainLookup(idx.brandOf, s2, hit.catKey) !== undefined);
    if (secs.length > 1) {
      const lines = [`*${String(hit.cat).toUpperCase()}*`];
      for (const s2 of secs) {
        const r2 = trainLookup(idx.rangeOf, s2, hit.catKey);
        const b2 = trainLookup(idx.brandOf, s2, hit.catKey);
        if (wantsBrand && b2) lines.push(`🏷 *${s2}:* ${b2}`);
        else if (r2) lines.push(`💰 *${s2}:* ${r2}`);
        else if (b2) lines.push(`🏷 *${s2}:* ${b2}`);
      }
      return { type: 'category', cat: hit.cat, text: lines.join('\n'), links: secs.map((s2) => searchLink(s2, hit.cat)).slice(0, 3) };
    }
  }

  const secName = hit.sec || Object.keys(idx.sections).find((s2) => (idx.sections[s2] || []).some((c) => trainKeyBase(catNorm(c)) === trainKeyBase(hit.catKey))) || '';
  const range = trainLookup(idx.rangeOf, secName, hit.catKey);
  const brands = trainLookup(idx.brandOf, secName, hit.catKey);
  const sizeV = trainLookup(idx.sizeOf, secName, hit.catKey);
  const fabV = trainLookup(idx.fabricOf, secName, hit.catKey);
  const colV = trainLookup(idx.colourOf, secName, hit.catKey);
  if (!range && !brands && !sizeV && !fabV && !colV) return null;

  const lines = [`*${secName} — ${String(hit.cat).toUpperCase()}*`];
  if (brands && (wantsBrand || !wantsRate)) lines.push(`🏷 Brands: ${brands}`);
  const askedDetail = wantsSize || wantsFab || wantsCol;
  const nothingElse = !range && !brands;
  if (sizeV && (wantsSize || nothingElse)) lines.push(`📏 Size: ${sizeV}`);
  if (fabV && (wantsFab || nothingElse)) lines.push(`🧵 Fabric: ${fabV}`);
  if (colV && (wantsCol || nothingElse)) lines.push(`🎨 Colours: ${colV}`);
  if (askedDetail && !(wantsSize && sizeV) && !(wantsFab && fabV) && !(wantsCol && colV)) {
    lines.push('💻 Is item ki *size / fabric / colour* ki poori detail catalogue me har design par likhi hai.');
  }
  if (range && (wantsRate || !wantsBrand)) lines.push(`💰 Rate: ${range}`);
  return { type: 'category', sec: secName, cat: hit.cat, text: lines.join('\n'), links: [searchLink(secName, hit.cat)] };
}

// 2. Direct question/answer match on important words (typo-tolerant).
function directAnswer(text) {
  const clean = trainVocab(text);
  const v = catNorm(clean);
  if (v.length < 3) return null;
  const msgW = trainWords(clean);
  if (!msgW.length) return null;
  const msgSet = new Set(msgW);
  let best = null;
  let bestScore = 0;
  for (const r of idx.rows) {
    if (!r.n) continue;
    let sc = 0;
    if (r.n === v) sc = 1000;
    else if (v.length >= 6 && r.n.includes(v) && v.length / r.n.length >= 0.6) sc = 400 + v.length;
    else {
      const qw = r.w;
      if (!qw.length) continue;
      let hit = 0;
      for (const w of qw) {
        if (msgSet.has(w)) { hit++; continue; }
        for (const m of msgW) {
          if (Math.abs(m.length - w.length) <= 1 && w.length >= 5 && levDist(m, w) <= 1) { hit++; break; }
        }
      }
      const cover = hit / qw.length;
      const enough = qw.length >= 2 || msgW.length <= 3;
      if (enough && cover >= 0.7 && hit >= 1) sc = Math.round(200 * cover) + hit * 5;
      else {
        const ratio = simRatio(v, r.n);
        if (ratio >= 0.85) sc = Math.round(150 * ratio);
      }
    }
    if (sc > bestScore) { bestScore = sc; best = r; }
  }
  if (!best) return null;
  // Short factual answers ("295-1200 Rs.") need the question as a label on the website.
  const textOut = best.a.length < 90 && !best.a.includes('\n') ? `*${catTitle(best.q.replace(/\?$/, ''))}:* ${best.a}` : best.a;
  return { type: 'direct', text: textOut, links: best.links || [], whatsapp: best.whatsapp, score: bestScore, question: best.q };
}

// 3. Keyword rules (the bot's auto-replies).
function triggerMatches(text, trigger, mode) {
  if (!trigger) return false;
  switch (mode) {
    case 'exact': return text === trigger;
    case 'starts': return text.startsWith(trigger);
    case 'word': {
      const esc = trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}([^\\p{L}\\p{N}]|$)`, 'u').test(text);
    }
    case 'smart': {
      const t = catNorm(trigger);
      if (!t) return false;
      if (trigger.includes(' ')) return text.includes(trigger) || simRatio(catNorm(text), t) >= 0.86;
      for (const w of text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)) {
        const n = catNorm(w);
        if (!n) continue;
        if (n === t) return true;
        if (t.length >= 5 && n.length >= 4 && (n.includes(t) || t.includes(n))
          && Math.min(n.length, t.length) / Math.max(n.length, t.length) >= 0.75) return true;
        const allow = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;
        const firstOk = t.length >= 6 || n.charAt(0) === t.charAt(0);
        if (allow && firstOk && Math.abs(n.length - t.length) <= allow && levDist(n, t) <= allow) return true;
      }
      return false;
    }
    default: return text.includes(trigger);
  }
}
function triggerScore(text, trigger, mode) {
  if (!triggerMatches(text, trigger, mode)) return 0;
  if (text === trigger) return 1000;
  if (trigger.includes(' ')) return text.includes(trigger) ? 200 + trigger.length : 120;
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return words.includes(trigger) ? 150 + trigger.length : 60 + trigger.length;
}
function ruleBlocked(rule, text) {
  if (!rule.unless?.length) return false;
  const t = ` ${String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return rule.unless.some((w) => { const k = String(w || '').toLowerCase().trim(); return k && t.includes(` ${k}`); });
}
function ruleAnswer(text) {
  const low = String(text || '').trim().toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const rule of K.rules) {
    if (ruleBlocked(rule, low)) continue;
    const bump = (rule.priority || 0) * 80;
    for (const trigger of rule.if_contains) {
      const raw = triggerScore(low, trigger, (rule.match || 'contains').toLowerCase());
      const sc = raw ? raw + bump : 0;
      if (sc > bestScore) { bestScore = sc; best = { rule, trigger, score: sc }; }
    }
  }
  if (!best) return null;
  // Long question matched only by one loose keyword: let the AI answer first (bot's "weak hit").
  const words = low.split(/\s+/).filter(Boolean).length;
  const weak = Boolean(best.rule.faq_q) && !best.rule.photos && words >= 6 && !best.trigger.includes(' ') && low !== best.trigger;
  return { type: 'rule', text: best.rule.reply, links: best.rule.links || [], whatsapp: best.rule.whatsapp, weak, trigger: best.trigger, section: best.rule.section };
}

// Greeting tokens some answers carry ({greeting}, {ji}, {name}, {festival}).
function personalize(text) {
  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  const greeting = hour >= 4 && hour <= 11 ? 'Good Morning' : hour >= 17 && hour <= 20 ? 'Shubh sandhya' : 'Namaste';
  return String(text || '')
    .replace(/\{greeting\}/g, greeting)
    .replace(/\{ji\}/g, 'ji')
    .replace(/\{name\}\s*/g, '')
    .replace(/[ \t]*\{festival\}[ \t]*\n?/g, '');
}

/**
 * Best answer from the bots' knowledge for one chat message, or null.
 * @param {string} message
 * @param {{ recentUserTexts?: string[] }} context  previous user messages (newest last), for "gents" → "sweatshirt" follow-ups
 */
export function matchKnowledge(message, { recentUserTexts = [] } = {}) {
  const text = String(message || '').trim();
  if (text.length < 2 || !K.rows.length) return null;
  let hintSec = '';
  for (const prev of [...recentUserTexts].reverse()) {
    for (const w of String(prev).toLowerCase().split(/[^\p{L}\p{N}]+/u)) { hintSec = trainSectionOf(w); if (hintSec) break; }
    if (hintSec) break;
  }
  const found = categoryAnswer(text, hintSec) || directAnswer(text) || ruleAnswer(text);
  return found ? { ...found, text: personalize(found.text) } : null;
}

/** Up to `limit` short knowledge snippets loosely related to the message (context for the AI). */
export function knowledgeContext(message, limit = 4) {
  const words = new Set(trainWords(trainVocab(message)));
  if (!words.size) return [];
  const scored = [];
  const seen = new Set();
  for (const r of idx.rows) {
    if (seen.has(r.a)) continue;
    const hits = r.w.filter((w) => words.has(w)).length;
    if (hits) { scored.push({ q: r.q, a: r.a, hits }); seen.add(r.a); }
  }
  return scored.sort((a, b) => b.hits - a.hits).slice(0, limit).map(({ q, a }) => `Q: ${q}\nA: ${a.slice(0, 400)}`);
}

export const knowledgeStats = () => ({ rows: K.rows.length, rules: K.rules.length, vocab: K.vocab.length, generatedAt: K.generatedAt });
