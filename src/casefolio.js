export const RECORD_KINDS = [
  'Evidence',
  'Timeline',
  'Issues',
  'Tasks',
  'Calendar',
  'Discovery',
  'People',
  'Finances',
  'Authorities',
  'Preparation',
  'Elements',
  'Statements',
  'Rules',
  'Relationships'
];

export const PHASES = [
  'Intake & investigation',
  'Pleadings & service',
  'Discovery',
  'Motions & hearings',
  'Settlement & ADR',
  'Trial & enforcement'
];

export const PHASE_CHECKLISTS = [
  [
    'Screen parties and conflicts',
    'Verify engagement and fee scope',
    'Evaluate claims, defenses and damages',
    'Check all limitation triggers',
    'Preserve originals and send approved holds',
    'Assess demand and early negotiation'
  ],
  [
    'Verify forum, venue and standing',
    'Prepare pleading, exhibits and summons',
    'Record filing and court assignment',
    'Log service and proof separately',
    'Track answers, counterclaims and challenges'
  ],
  [
    'Plan scope, custodians and production format',
    'Draft interrogatories, production and admission requests',
    'Track responses, privilege and deficiencies',
    'Evaluate third-party subpoenas',
    'Prepare depositions and index transcript lines',
    'Schedule experts and exchange reports'
  ],
  [
    'Collect local rules and standing orders',
    'Track conferences and briefing schedules',
    'Assess discovery motions',
    'Map dispositive arguments to evidence',
    'Record signed orders and resulting dates'
  ],
  [
    'Update damages with source records',
    'Set confidential authority and negotiation goals',
    'Prepare mediation or arbitration materials',
    'Review offers, releases, tax and payment terms',
    'Track performance and dismissal conditions'
  ],
  [
    'Prepare witness and exhibit lists',
    'Review motions in limine, voir dire and instructions',
    'Rehearse opening, examination and closing',
    'Record verdict and judgment entry',
    'Verify post-trial and appellate deadlines',
    'Track stays, enforcement and satisfaction'
  ]
];

export const DEFAULT_FORUMS = ['General', 'Federal', 'State', 'Arbitration'];

export const STATUSES_BY_KIND = {
  Tasks: ['Open', 'In progress', 'Done'],
  Calendar: ['Unconfirmed', 'Confirmed', 'Done'],
  Discovery: ['Planned', 'Requested', 'Received', 'Deficient', 'Done'],
  Evidence: ['Review', 'Verified', 'Disputed', 'Reported']
};

export const ALL_STATUSES = [
  'Review',
  'Verified',
  'Reported',
  'Disputed',
  'Draft',
  'Open',
  'Planned',
  'Unconfirmed',
  'Confirmed',
  'Requested',
  'Received',
  'Deficient',
  'In progress',
  'Done'
];

export const TAGS_BY_KIND = {
  Evidence: [
    'Document',
    'Email',
    'Review memo',
    'Pleading',
    'Transcript',
    'Interrogatory',
    'Order',
    'Filing',
    'Financial record',
    'Metadata',
    'Other'
  ],
  Finances: ['Transfer', 'Charge', 'Distribution', 'Balance', 'Invoice'],
  Elements: ['Claim', 'Defense'],
  Preparation: [
    'Deposition',
    'Counterargument',
    'Hearing',
    'Discrepancy',
    'Settlement',
    'Trial',
    'Appeal',
    'Enforcement'
  ],
  Discovery: [
    'Production',
    'Admission',
    'Interrogatory',
    'Subpoena',
    'Deposition',
    'Expert'
  ],
  Rules: ['Order', 'Local rule', 'Standing order']
};

export const MAX_ENCRYPTED_BYTES = 90 * 1024 * 1024;
export const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024;

export const normalizeText = (value) =>
  (value || '').trim().replace(/\s+/g, ' ').toLowerCase();

export const isIsoDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value || '') &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;

export const formatDate = (value) => {
  if (!value) return 'No date';
  if (!isIsoDate(value)) return value;
  const d = new Date(`${value}T12:00:00Z`);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  });
};

export const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD'
  });

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}

export function base64ToBytes(base64) {
  return Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
}

export function createRecord(kind = 'Evidence', overrides = {}) {
  const defaultStatus =
    kind === 'Tasks'
      ? 'Open'
      : kind === 'Calendar'
        ? 'Unconfirmed'
        : kind === 'Discovery'
          ? 'Planned'
          : 'Review';
  return {
    id: crypto.randomUUID(),
    kind,
    title: '',
    note: '',
    date: '',
    status: defaultStatus,
    links: [],
    priority: 'Normal',
    forum: 'General',
    stage: 0,
    ...overrides
  };
}

export function createEmptyWorkspace() {
  return {
    rev: 0,
    phase: 0,
    matter: {
      title: 'Untitled Matter',
      practiceArea: 'Civil Litigation',
      forums: [...DEFAULT_FORUMS],
      ownerName: 'Case Owner'
    },
    records: [],
    checks: {},
    log: [],
    files: {},
    role: 'Owner'
  };
}

async function deriveAesKey(passphrase, saltBytes) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes,
      iterations: 600000
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt workspace into the Casefolio-1 envelope (PBKDF2-SHA256 600k + AES-256-GCM).
 */
export async function encryptWorkspace(workspace, passphrase) {
  if (!passphrase || passphrase.length < 8) {
    throw new Error('Use a passphrase of at least 8 characters.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const plaintext = textEncoder.encode(JSON.stringify(workspace));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );
  return JSON.stringify({
    format: 'Casefolio-1',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(ciphertext))
  });
}

/**
 * Decrypt a Casefolio-1 file or open an unencrypted JSON index export.
 */
export async function parseWorkspaceFile(rawText, passphrase = '') {
  let payload = JSON.parse(rawText);
  const encrypted = payload?.format === 'Casefolio-1';

  if (encrypted) {
    if (!passphrase) {
      throw new Error('Enter the passphrase for this encrypted .casefolio file.');
    }
    const key = await deriveAesKey(passphrase, base64ToBytes(payload.salt));
    const plainBytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(payload.iv) },
      key,
      base64ToBytes(payload.data)
    );
    payload = JSON.parse(textDecoder.decode(plainBytes));
  }

  if (
    !Array.isArray(payload?.records) ||
    !Number.isInteger(payload.phase) ||
    payload.phase < 0 ||
    payload.phase > 5
  ) {
    throw new Error('Invalid Casefolio index format.');
  }

  const next = createEmptyWorkspace();
  next.phase = payload.phase;
  next.rev = Number(payload.rev) || 0;
  if (payload.matter && typeof payload.matter === 'object') {
    next.matter = {
      title: String(payload.matter.title || 'Untitled Matter').slice(0, 140),
      practiceArea: String(payload.matter.practiceArea || 'Civil Litigation').slice(0, 120),
      forums:
        Array.isArray(payload.matter.forums) && payload.matter.forums.length
          ? payload.matter.forums.map((f) => String(f).trim()).filter(Boolean)
          : [...DEFAULT_FORUMS],
      ownerName: String(payload.matter.ownerName || 'Case Owner').slice(0, 80)
    };
  }
  if (payload.checks && typeof payload.checks === 'object') {
    next.checks = { ...payload.checks };
  }

  for (const record of payload.records) {
    if (
      !RECORD_KINDS.includes(record.kind) ||
      typeof record.title !== 'string' ||
      typeof record.note !== 'string' ||
      typeof record.date !== 'string' ||
      typeof record.id !== 'string' ||
      !Array.isArray(record.links) ||
      !/^[-a-zA-Z0-9]+$/.test(record.id) ||
      (record.source && !/^https:\/\//.test(record.source))
    ) {
      throw new Error('One or more records failed validation.');
    }

    const clean = { ...record };
    if (clean.blob) {
      if (encrypted && payload.files?.[clean.id] && typeof payload.files[clean.id] === 'string') {
        next.files[clean.id] = payload.files[clean.id];
        clean.blob = 'local';
      } else {
        clean.blob = undefined;
        clean.note +=
          '\n\nOriginal file held online. Download from Evidence and attach a copy if needed offline.';
      }
    }
    next.records.push(clean);
  }

  if (Array.isArray(payload.log)) {
    next.log = payload.log.slice(0, 300);
  }

  return { workspace: next, encrypted };
}

export async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function attachFileToRecord(record, file, filesMap) {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error('Each local attachment may be up to 12 MB.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = await sha256Hex(bytes);
  if (record.hash && record.hash !== hash) {
    throw new Error('This file differs from the recorded SHA-256 hash. Add it as a separate record.');
  }
  const updated = {
    ...record,
    file: file.name,
    blob: 'local',
    hash,
    updated: new Date().toISOString()
  };
  if (/\.(txt|md|csv|eml|ics)$/i.test(file.name) && !updated.raw) {
    updated.raw = textDecoder.decode(bytes).slice(0, 70000);
  }
  const nextFiles = { ...filesMap, [updated.id]: bytesToBase64(bytes) };
  return { record: updated, files: nextFiles };
}

/**
 * Exact quote verification against linked Evidence records' indexed text.
 */
export function findMatchingSource(statement, records) {
  if (!statement?.quote?.trim()) return undefined;
  return records.find(
    (r) =>
      statement.links.includes(r.id) &&
      r.kind === 'Evidence' &&
      typeof r.raw === 'string' &&
      r.raw.includes(statement.quote)
  );
}

/**
 * Discrepancy radar: pairs of Statements matching on subject + field with differing values.
 */
export function findDiscrepancies(records) {
  const structured = records.filter(
    (r) =>
      r.kind === 'Statements' &&
      normalizeText(r.subject) &&
      normalizeText(r.field) &&
      normalizeText(r.value)
  );
  const pairs = [];
  for (let i = 0; i < structured.length; i += 1) {
    for (let j = i + 1; j < structured.length; j += 1) {
      const a = structured[i];
      const b = structured[j];
      if (
        normalizeText(a.subject) === normalizeText(b.subject) &&
        normalizeText(a.field) === normalizeText(b.field) &&
        normalizeText(a.value) !== normalizeText(b.value)
      ) {
        pairs.push([a, b]);
      }
    }
  }
  return pairs;
}

/**
 * Financial return-path cycle detection, duplicate detection, and date inversion checks.
 */
export function traceFinancialSignals(records) {
  const directed = records.filter((r) => r.kind === 'Finances' && r.from && r.to);
  const findings = [];
  const seenCycles = new Set();
  let steps = 0;

  const dfs = (chain, origin) => {
    if (++steps > 20000) return;
    const last = chain[chain.length - 1];
    if (normalizeText(last.to) === origin) {
      const key = chain.map((item) => item.id).sort().join('|');
      if (!seenCycles.has(key)) {
        findings.push({ msg: 'Possible return path', chain });
        seenCycles.add(key);
      }
      return;
    }
    if (chain.length >= 5 || findings.length > 50) return;
    for (const candidate of directed) {
      if (
        normalizeText(candidate.from) === normalizeText(last.to) &&
        !chain.includes(candidate) &&
        (!candidate.date || !last.date || candidate.date >= last.date)
      ) {
        dfs([...chain, candidate], origin);
      }
    }
  };

  let budget = 25000;
  for (const start of directed) {
    budget -= directed.length;
    if (budget < 0) break;
    dfs([start], normalizeText(start.from));
  }

  const dupMap = new Map();
  for (const tx of records.filter((r) => r.kind === 'Finances' && r.amount !== undefined)) {
    const key = [
      tx.date,
      normalizeText(tx.from),
      normalizeText(tx.to),
      tx.amount,
      tx.from && tx.to ? '' : normalizeText(tx.title)
    ].join('|');
    if (dupMap.has(key)) {
      findings.push({ msg: 'Possible duplicate', chain: [dupMap.get(key), tx] });
    }
    dupMap.set(key, tx);
  }

  for (const row of records.filter((r) => r.end && r.date && r.end < r.date)) {
    findings.push({ msg: 'End precedes start', chain: [row] });
  }

  return findings;
}

/**
 * Rule-based deadline calculator.
 */
export function computeRuleDeadlines(records) {
  const rules = records.filter(
    (r) => r.kind === 'Rules' && Number.isFinite(r.days) && r.field
  );
  const triggers = records.filter(
    (r) => ['Timeline', 'Evidence'].includes(r.kind) && isIsoDate(r.date)
  );
  const computed = [];
  for (const rule of rules) {
    const keyword = normalizeText(rule.field);
    for (const trigger of triggers) {
      if (rule.forum !== 'General' && trigger.forum !== rule.forum) continue;
      if (!normalizeText(`${trigger.title} ${trigger.tag || ''}`).includes(keyword)) {
        continue;
      }
      const d = new Date(`${trigger.date}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() + Number(rule.days));
      computed.push({
        date: d.toISOString().slice(0, 10),
        trigger,
        rule
      });
    }
  }
  return computed.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Parse transaction CSV with headers: date,from,to,amount,description (1-100 rows).
 */
export function parseTransactionsCsv(csvText) {
  const rows = [];
  let inQuotes = false;
  let cell = '';
  let row = [];

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && (ch === ',' || ch === '\n')) {
      row.push(cell.trim());
      cell = '';
      if (ch === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (ch !== '\r') {
      cell += ch;
    }
  }

  if (inQuotes) throw new Error('Unclosed CSV quotation.');
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);

  const header = rows.shift()?.map(normalizeText).join(',');
  if (header !== 'date,from,to,amount,description' || !rows.length || rows.length > 100) {
    throw new Error('Use the five headers (date,from,to,amount,description) and 1–100 rows.');
  }

  return rows.map((cols, index) => {
    const [date, from, to, rawAmount, description] = cols;
    const amount = Number(String(rawAmount || '').replace(/[$,]/g, ''));
    if (
      cols.length !== 5 ||
      !from ||
      !to ||
      !description ||
      !rawAmount ||
      !Number.isFinite(amount) ||
      !isIsoDate(date)
    ) {
      throw new Error(`Check row ${index + 2}.`);
    }
    return createRecord('Finances', {
      date,
      from,
      to,
      title: description,
      amount,
      tag: 'Transfer',
      note: `Imported CSV row ${index + 2}. Verify against source.`
    });
  });
}

function cleanText(val) {
  return String(val ?? '').trim();
}

/**
 * Parse Docket, Production, or Research JSON arrays (or { results: [...] }).
 */
export function parseJsonImport(jsonText, format, forum, existingRecords) {
  let list = JSON.parse(jsonText);
  if (!Array.isArray(list)) list = list?.results;
  if (!Array.isArray(list) || !list.length || list.length > 100) {
    throw new Error('Use 1–100 entries in a JSON array or a { "results": [...] } object.');
  }

  const seenRules = new Set(existingRecords.map((r) => r.rule).filter(Boolean));
  const imported = [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid entry ${i + 1}.`);
    }
    const isDocket = format === 'Docket';
    const isResearch = format === 'Research';
    const kind = isDocket ? 'Timeline' : isResearch ? 'Authorities' : 'Evidence';
    const desc = cleanText(item.description || item.notes || item.text);
    const date = cleanText(item.date_filed || item.date);
    const source = cleanText(item.absolute_url || item.url || item.resource_uri);
    const bates = [cleanText(item.bates || item.BEGDOC), cleanText(item.ENDDOC)]
      .filter(Boolean)
      .join(' – ');
    const title = cleanText(item.title || item.filename || item.citation) || desc.slice(0, 180);
    const importKey = `${format}-${forum}-${isDocket ? `${cleanText(item.docket)}-` : ''}${
      cleanText(item.id) || bates || `${title}${date}`
    }`;

    if (
      !title ||
      (date && !isIsoDate(date)) ||
      (isDocket && !date) ||
      title.length > 500 ||
      desc.length > 35000 ||
      importKey.length > 500 ||
      (source && !/^https:\/\//.test(source))
    ) {
      throw new Error(`Check title, ISO date, length, and HTTPS source at entry ${i + 1}.`);
    }

    if (seenRules.has(importKey)) continue;
    seenRules.add(importKey);

    let note = desc;
    if (isDocket) {
      note = [`Docket ${cleanText(item.docket)}`, `Entry ${cleanText(item.entry_number)}`, desc]
        .filter(Boolean)
        .join(' ');
    } else if (!isResearch) {
      note = `Privilege tag: ${cleanText(item.privilege || item.PRIVILEGE || 'Review')}\n${desc}`.trim();
    }

    imported.push(
      createRecord(kind, {
        title,
        date,
        forum,
        source: source || undefined,
        bates: bates || undefined,
        note,
        restricted: true,
        tag: isDocket ? 'Filing' : isResearch ? 'Research' : 'Document',
        rule: importKey
      })
    );
  }

  return imported;
}

/**
 * Parse native .eml or .ics metadata headers into an Evidence record.
 */
export function parseNativeFileMeta(fileName, contentText, forum) {
  const isIcs = /\.ics$/i.test(fileName);
  const isEml = /\.eml$/i.test(fileName);
  const rec = createRecord('Evidence', {
    forum,
    title: fileName.slice(0, 450),
    tag: isEml ? 'Email' : isIcs ? 'Calendar invite' : 'Document',
    restricted: true
  });

  if (!isIcs && !isEml) return rec;

  const headerBlock = (isEml ? contentText.split(/\r?\n\r?\n/)[0] : contentText).replace(
    /\r?\n[ \t]/g,
    ' '
  );
  const getHeader = (name) =>
    headerBlock
      .split(/\r?\n/)
      .find(
        (line) =>
          line.toUpperCase().startsWith(`${name}:`) ||
          line.toUpperCase().startsWith(`${name};`)
      );

  const keys = isEml
    ? ['SUBJECT', 'DATE', 'FROM', 'TO', 'MESSAGE-ID', 'IN-REPLY-TO']
    : ['SUMMARY', 'DTSTART', 'DTEND', 'UID', 'LOCATION'];

  rec.note =
    keys.map(getHeader).filter(Boolean).join('\n').slice(0, 20000) +
    '\nOriginal retained. Verify dates, time zones, and encoded fields against the file.';
  rec.title = (getHeader(keys[0])?.split(':').slice(1).join(':').trim() || fileName).slice(0, 460);

  if (isEml) {
    const parsed = Date.parse((getHeader('DATE') || '').slice(5));
    if (Number.isFinite(parsed)) {
      rec.date = new Date(parsed).toISOString().slice(0, 10);
      rec.note += ' Indexed date in UTC.';
    }
  } else {
    const match = getHeader('DTSTART')?.match(/:(\d{4})(\d{2})(\d{2})/);
    if (match) rec.date = `${match[1]}-${match[2]}-${match[3]}`;
  }
  return rec;
}

/* ---------------- IndexedDB local auto-save ---------------- */

const DB_NAME = 'casefolio-local-db';
const STORE_NAME = 'workspaces';
const WORKSPACE_KEY = 'current';

function openLocalDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveWorkspaceLocal(workspace) {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(workspace, WORKSPACE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadWorkspaceLocal() {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(WORKSPACE_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function clearWorkspaceLocal() {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(WORKSPACE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
