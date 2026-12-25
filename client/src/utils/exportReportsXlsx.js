/**
 * Zero-dependency, minimal-size Excel (.xlsx / OOXML) exporter.
 * Runs 100% client-side from already-fetched report data (0 extra network requests).
 * Uses native CompressionStream('deflate-raw') with clean STORE fallback.
 */
import {
  SESSION_METRICS,
  computeSessionTotals,
  formatBudgetRange,
  formatBusinessType,
  formatSourceLabel,
} from './reportFormatting.js';

const encoder = new TextEncoder();

// Standard IEEE 802.3 CRC32 table
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let j = 0; j < 8; j += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

async function deflateRaw(bytes) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

function writeU16(view, offset, val) { view.setUint16(offset, val & 0xffff, true); }
function writeU32(view, offset, val) { view.setUint32(offset, val >>> 0, true); }

async function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBytes = encoder.encode(name);
    const rawBytes = typeof content === 'string' ? encoder.encode(content) : content;
    const crc = crc32(rawBytes);
    const compressed = await deflateRaw(rawBytes);
    const useDeflate = compressed !== null && compressed.length < rawBytes.length;
    const payload = useDeflate ? compressed : rawBytes;
    const method = useDeflate ? 8 : 0;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    writeU32(lv, 0, 0x04034b50);
    writeU16(lv, 4, 20);
    writeU16(lv, 6, 0x0800); // UTF-8 filename flag
    writeU16(lv, 8, method);
    writeU16(lv, 10, 0);
    writeU16(lv, 12, 0x5421);
    writeU32(lv, 14, crc);
    writeU32(lv, 18, payload.length);
    writeU32(lv, 22, rawBytes.length);
    writeU16(lv, 26, nameBytes.length);
    writeU16(lv, 28, 0);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, payload);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    writeU32(cv, 0, 0x02014b50);
    writeU16(cv, 4, 20);
    writeU16(cv, 6, 20);
    writeU16(cv, 8, 0x0800);
    writeU16(cv, 10, method);
    writeU16(cv, 12, 0);
    writeU16(cv, 14, 0x5421);
    writeU32(cv, 16, crc);
    writeU32(cv, 20, payload.length);
    writeU32(cv, 24, rawBytes.length);
    writeU16(cv, 28, nameBytes.length);
    writeU16(cv, 30, 0);
    writeU16(cv, 32, 0);
    writeU16(cv, 34, 0);
    writeU16(cv, 36, 0);
    writeU32(cv, 38, 0);
    writeU32(cv, 42, offset);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + payload.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  writeU32(ev, 0, 0x06054b50);
  writeU16(ev, 4, 0);
  writeU16(ev, 6, 0);
  writeU16(ev, 8, entries.length);
  writeU16(ev, 10, entries.length);
  writeU32(ev, 12, centralSize);
  writeU32(ev, 16, offset);
  writeU16(ev, 20, 0);

  return new Blob([...localParts, ...centralParts, end], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function escapeXml(value) {
  let clean = '';
  const text = String(value ?? '');
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d || code >= 0x20) {
      clean += text[i];
    }
  }
  return clean
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(index) {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Style indices (matches xl/styles.xml):
 * 0: default text
 * 1: bold header (navy fill, white bold text)
 * 2: integer (#,##0)
 * 3: percent (0.0%)
 * 4: section title (bold navy text, soft cream fill)
 */
function buildSheetXml(rows, colWidths, freezeTopRow = true) {
  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const sheetRowsXml = rows
    .map((row, rIdx) => {
      if (!row || row.length === 0) return `<row r="${rIdx + 1}"/>`;
      const cellsXml = row
        .map((cell, cIdx) => {
          const ref = `${colLetter(cIdx)}${rIdx + 1}`;
          if (cell === null || cell === undefined || cell === '') {
            return `<c r="${ref}" t="inlineStr"><is><t></t></is></c>`;
          }
          if (typeof cell === 'object' && cell !== null) {
            const styleAttr = cell.s !== undefined ? ` s="${cell.s}"` : '';
            if (typeof cell.v === 'number' && Number.isFinite(cell.v)) {
              return `<c r="${ref}"${styleAttr}><v>${cell.v}</v></c>`;
            }
            const safe = escapeXml(cell.v);
            return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${safe}</t></is></c>`;
          }
          if (typeof cell === 'number' && Number.isFinite(cell)) {
            return `<c r="${ref}" s="2"><v>${cell}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join('');

  const viewXml = freezeTopRow
    ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    viewXml +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${sheetRowsXml}</sheetData>` +
    '</worksheet>'
  );
}

const hdr = (text) => ({ v: text, s: 1 });
const sec = (text) => ({ v: text, s: 4 });
const pct = (value) => (typeof value === 'number' && Number.isFinite(value) ? { v: value, s: 3 } : '—');
const num = (value) => ({ v: Number(value) || 0, s: 2 });

function buildWorkbookSheets(data) {
  const sources = Array.isArray(data?.sources) ? data.sources : [];
  const signupSources = Array.isArray(data?.signupSources) ? data.signupSources : [];
  const buyerProfiles = Array.isArray(data?.buyerProfiles) ? data.buyerProfiles : [];
  const buyerLeads = Array.isArray(data?.buyerLeads) ? data.buyerLeads : [];
  const totals = computeSessionTotals(sources);
  const totalSignups = signupSources.reduce((sum, r) => sum + (Number(r.signups) || 0), 0);
  const totalBuyers = buyerProfiles.reduce((sum, r) => sum + (Number(r.buyers) || 0), 0);
  const istDateTime = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  const formatIst = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : istDateTime.format(d);
  };
  const generatedAt = istDateTime.format(new Date());

  // Sheet 1: Summary
  const summaryRows = [
    [hdr('Metric'), hdr('Value')],
    ['Report Period', `${data.from} to ${data.to} (${data.days || 0} days)`],
    ['Generated At (IST)', generatedAt],
    ['Unique Traffic Sources', num(sources.length)],
    [],
    [sec('Session Totals'), sec('')],
    ...SESSION_METRICS.map(([key, label]) => [label, num(totals[key])]),
    ['Bounce Rate', pct(totals.bounceRate)],
    [],
    [sec('Buyer Summary'), sec('')],
    ['Registered Buyer Leads', num(buyerLeads.length)],
    ['Attributed Buyer Sign-ups', num(totalSignups)],
    ['Buyer Profiles Recorded', num(totalBuyers)],
    ['Unique Profile Segments', num(buyerProfiles.length)],
  ];

  // Sheet 2: Traffic Attribution
  const trafficRows = [
    [hdr('Source'), hdr('Raw Source'), hdr('Medium'), hdr('Campaign'), hdr('Visits'), hdr('Page Views')],
    ...sources.map((row) => {
      const { label, raw } = formatSourceLabel(row.source);
      return [label, raw, row.medium || '', row.campaign || '', num(row.visits), num(row.pageViews)];
    }),
    [],
    [sec('Buyer Sign-ups by Source'), sec(''), sec(''), sec(''), sec('')],
    [hdr('Source'), hdr('Raw Source'), hdr('Medium'), hdr('Campaign'), hdr('Sign-ups')],
    ...signupSources.map((row) => {
      const { label, raw } = formatSourceLabel(row.source);
      return [label, raw, row.medium || '', row.campaign || '', num(row.signups)];
    }),
  ];

  // Sheet 3: Session Analytics
  const sessionRows = [
    [
      hdr('Source'),
      hdr('Raw Source'),
      hdr('Medium'),
      hdr('Campaign'),
      ...SESSION_METRICS.map(([, label]) => hdr(label)),
      hdr('Bounce Rate'),
    ],
    ...sources.map((row) => {
      const { label, raw } = formatSourceLabel(row.source);
      return [
        label,
        raw,
        row.medium || '',
        row.campaign || '',
        ...SESSION_METRICS.map(([key]) => num(row[key])),
        pct(row.bounceRate),
      ];
    }),
  ];

  // Sheet 4: Buyer Demographics
  const buyerRows = [
    [
      hdr('Business Type'),
      hdr('Budget Range'),
      hdr('State'),
      hdr('City'),
      hdr('Categories Count'),
      hdr('Interested Categories'),
      hdr('Buyers'),
    ],
    ...buyerProfiles.map((row) => {
      const cats = Array.isArray(row.interestedCategories) ? row.interestedCategories : [];
      return [
        formatBusinessType(row.businessType) || 'Unspecified',
        formatBudgetRange(row.budgetRange) || 'Unspecified',
        row.state || '—',
        row.city || '—',
        num(cats.length),
        cats.length ? cats.join(', ') : '—',
        num(row.buyers),
      ];
    }),
  ];

  // Sheet 5: Buyer Leads
  const leadRows = [
    [
      hdr('Name'),
      hdr('Phone'),
      hdr('Signed Up (IST)'),
      hdr('Last Sign-in (IST)'),
      hdr('OTP Verified'),
      hdr('Source'),
      hdr('Raw Source'),
      hdr('Business Type'),
      hdr('Budget Range'),
      hdr('State'),
      hdr('City'),
      hdr('Interested Categories'),
      hdr('Inquiries'),
      hdr('Meetings'),
    ],
    ...buyerLeads.map((row) => {
      const { label, raw } = formatSourceLabel(row.source);
      const cats = Array.isArray(row.interestedCategories) ? row.interestedCategories : [];
      return [
        row.name || '—',
        row.phone || '—',
        formatIst(row.signedUpAt),
        formatIst(row.lastLoginAt),
        row.otpVerified ? 'Yes' : 'No',
        row.source ? label : '—',
        raw || '',
        formatBusinessType(row.businessType) || '—',
        formatBudgetRange(row.budgetRange) || '—',
        row.state || '—',
        row.city || '—',
        cats.length ? cats.join(', ') : '—',
        num(row.inquiries),
        num(row.meetings),
      ];
    }),
  ];

  return [
    { name: 'Summary', rows: summaryRows, widths: [30, 32], freeze: true },
    { name: 'Traffic Attribution', rows: trafficRows, widths: [24, 34, 16, 20, 12, 13], freeze: true },
    {
      name: 'Session Analytics',
      rows: sessionRows,
      widths: [24, 34, 14, 18, 10, 12, 13, 14, 13, 15, 13, 10, 10, 15, 13],
      freeze: true,
    },
    { name: 'Buyer Demographics', rows: buyerRows, widths: [18, 22, 16, 16, 16, 48, 10], freeze: true },
    {
      name: 'Buyer Leads',
      rows: leadRows,
      widths: [22, 18, 20, 20, 13, 20, 28, 18, 22, 16, 16, 42, 11, 11],
      freeze: true,
    },
  ];
}

const STYLES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts>' +
  '<fonts count="3">' +
  '<font><sz val="10"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="10"/><color rgb="FF102A43"/><name val="Calibri"/></font>' +
  '</fonts>' +
  '<fills count="4">' +
  '<fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF102A43"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFF4EFE4"/></patternFill></fill>' +
  '</fills>' +
  '<borders count="2">' +
  '<border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD9E2EC"/></bottom><diagonal/></border>' +
  '</borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="5">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
  '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
  '</cellXfs>' +
  '</styleSheet>';

export async function downloadReportsXlsx(data) {
  const sheets = buildWorkbookSheets(data);
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sheets
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join('') +
    '</Types>';

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    sheets.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
    '</sheets>' +
    '</workbook>';

  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    sheets
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join('') +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    '</Relationships>';

  const entries = [
    { name: '[Content_Types].xml', content: contentTypes },
    { name: '_rels/.rels', content: rootRels },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { name: 'xl/styles.xml', content: STYLES_XML },
    ...sheets.map((s, i) => ({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      content: buildSheetXml(s.rows, s.widths, s.freeze),
    })),
  ];

  const blob = await buildZip(entries);
  const from = String(data?.from || 'start').replace(/[^\d-]/g, '');
  const to = String(data?.to || 'end').replace(/[^\d-]/g, '');
  const filename = `chaman-knit-reports_${from}_to_${to}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { filename, bytes: blob.size, sheets: sheets.length };
}
