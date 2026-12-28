import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookMarked,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock3,
  Download,
  Ellipsis,
  FileBox,
  FilePenLine,
  FileText,
  Flag,
  FolderOpen,
  Inbox,
  Landmark,
  LayoutDashboard,
  Link2,
  ListTodo,
  LockKeyhole,
  Menu,
  Network,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  ScanSearch,
  Search,
  Settings2,
  Users,
  Waypoints,
  X
} from 'lucide-react';
import {
  ALL_STATUSES,
  DEFAULT_FORUMS,
  MAX_ATTACHMENT_BYTES,
  MAX_ENCRYPTED_BYTES,
  PHASES,
  PHASE_CHECKLISTS,
  RECORD_KINDS,
  STATUSES_BY_KIND,
  TAGS_BY_KIND,
  attachFileToRecord,
  base64ToBytes,
  clearWorkspaceLocal,
  computeRuleDeadlines,
  createEmptyWorkspace,
  createRecord,
  encryptWorkspace,
  findDiscrepancies,
  findMatchingSource,
  formatCurrency,
  formatDate,
  loadWorkspaceLocal,
  parseJsonImport,
  parseNativeFileMeta,
  parseTransactionsCsv,
  parseWorkspaceFile,
  saveWorkspaceLocal,
  traceFinancialSignals
} from './casefolio.js';
import { exportBinaryFile, exportTextFile, isNativePlatform } from './androidBridge.js';

const SINGULAR_KIND = {
  Evidence: 'evidence item',
  Timeline: 'timeline entry',
  Issues: 'issue',
  Tasks: 'task',
  Calendar: 'deadline',
  Discovery: 'discovery item',
  People: 'person',
  Finances: 'financial record',
  Authorities: 'authority',
  Preparation: 'prep note',
  Elements: 'element',
  Statements: 'statement',
  Rules: 'rule',
  Relationships: 'relationship'
};

const NAV_GROUPS = [
  [
    'Workspace',
    [
      ['Overview', LayoutDashboard],
      ['Evidence', FolderOpen],
      ['Timeline', Clock3],
      ['Tasks', ListTodo],
      ['Calendar', CalendarDays]
    ]
  ],
  [
    'Case analysis',
    [
      ['Issues', Flag],
      ['Proof map', ChartNoAxesCombined],
      ['Radar', ScanSearch],
      ['Finances', Landmark]
    ]
  ],
  [
    'Litigation',
    [
      ['Workflow', Waypoints],
      ['Discovery', FileBox],
      ['Drafting', FilePenLine],
      ['Binder', BookMarked],
      ['Imports', Inbox],
      ['More', Ellipsis]
    ]
  ]
];

const PAGE_TITLES = {
  Overview: 'Case overview',
  Evidence: 'Evidence library',
  Timeline: 'Case timeline',
  Tasks: 'Task list',
  Calendar: 'Deadline calendar',
  Issues: 'Issues & claims',
  'Proof map': 'Proof map',
  Radar: 'Discrepancy radar',
  Finances: 'Financial tracing',
  Workflow: 'Litigation workflow',
  Discovery: 'Discovery log',
  Drafting: 'Source-linked drafting',
  Binder: 'Case binder',
  Imports: 'Import center',
  More: 'More tools',
  Settings: 'Workspace settings',
  Authorities: 'Legal authorities',
  People: 'People & entities',
  Preparation: 'Case preparation',
  Elements: 'Claim & defense elements',
  Statements: 'Witness statements',
  Rules: 'Court rules',
  Relationships: 'Entity relationships'
};

const MORE_TOOL_ITEMS = [
  ['Authorities', FileText, 'Cases, statutes, orders, and citations'],
  ['People', Users, 'Parties, witnesses, counsel, and experts'],
  ['Preparation', Archive, 'Hearings, depositions, and trial notes'],
  ['Elements', Scale, 'Individual claim and defense elements'],
  ['Statements', ScanSearch, 'Structured quotes for discrepancy checks'],
  ['Rules', CalendarDays, 'Deadline offsets linked to event triggers'],
  ['Relationships', Network, 'Directed links between people and accounts'],
  ['Settings', Settings2, 'Matter settings, backups, and change log']
];

function CourthouseArt() {
  return (
    <svg
      aria-hidden="true"
      className="court"
      viewBox="0 0 520 210"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
    >
      <defs>
        <pattern id="cf-hatch" width="4" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5L4 0" strokeWidth=".6" />
        </pattern>
        <g id="cf-col">
          <path
            d="M-17 0H17V4H-17ZM-14 5H14L10 11H-10ZM-10 12H10L12 97H-12Z"
            fill="#e7f1ee"
          />
          <path d="M-12 14H12M-13 94H13M-14 97H14V101H-14ZM-17 102H17V106H-17Z" />
          {[-8, -5, -2, 1, 4, 7].map((x) => (
            <path key={x} d={`M${x} 16l${x * 0.21} 76`} />
          ))}
        </g>
      </defs>
      <path d="M4 197H520M32 193H518M65 186H515M81 181H489M93 177H480M102 172H469M110 168H463M72 167V62H501V167" />
      <path d="M48 54H515V62H48ZM61 50H507V54H61ZM76 48V37H492V48M78 42H491M70 70H504M70 74H504M70 158H504M70 162H504" />
      {[83, 116, 445, 478].map((x) => (
        <g key={x} transform={`translate(${x} 80)`}>
          <path d="M0 0H19V60H0ZM-3 62H22M-4 -2H22M0 20H19M0 40H19M9 1V60" fill="url(#cf-hatch)" />
        </g>
      ))}
      <path fill="#e7f1ee" d="M122 54L286 0L455 54V69H122Z" />
      <path d="M122 54H455M124 57H454M124 66H454M143 50L286 5L433 50" />
      {[160, 223, 286, 349, 412].map((x) => (
        <use key={x} href="#cf-col" transform={`translate(${x} 66)`} />
      ))}
      <path d="M268 167V118Q286 102 304 118V167Z" fill="#d9e8e3" />
    </svg>
  );
}

function WelcomeScreen({ onStartEmpty, onOpenFile, savedWorkspace, onResumeSaved, onDiscardSaved }) {
  const [file, setFile] = useState(null);
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleOpen(e) {
    e.preventDefault();
    if (!file) {
      setError('Select a .casefolio or JSON export file first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (file.size > MAX_ENCRYPTED_BYTES) {
        throw new Error('File exceeds the 90 MB limit.');
      }
      const text = await file.text();
      const result = await parseWorkspaceFile(text, passphrase);
      onOpenFile(result.workspace, !result.encrypted);
    } catch (err) {
      setError(
        err?.message || 'Could not open this file. Check the passphrase, format, and size.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="welcome">
      <div className="hero">
        <CourthouseArt />
        <div className="heroText">
          <span className="kicker">CASEFOLIO / OFFLINE EDITION</span>
          <h1>Open your case</h1>
          <p>Work privately on-device with zero network requests.</p>
        </div>
      </div>

      {savedWorkspace && (
        <section className="pad">
          <div className="cardhead">
            <h3>Resume saved workspace</h3>
            <span className="pill Verified">Local IndexedDB</span>
          </div>
          <p>
            <strong>{savedWorkspace.matter?.title || 'Untitled Matter'}</strong>
            <small>
              {savedWorkspace.records?.length || 0} records · Rev {savedWorkspace.rev || 0} ·{' '}
              {PHASES[savedWorkspace.phase || 0]}
            </small>
          </p>
          <div className="action-row">
            <button type="button" className="primary" onClick={onResumeSaved}>
              <FolderOpen /> Open saved workspace
            </button>
            <button type="button" className="secondary" onClick={onDiscardSaved}>
              Clear local copy
            </button>
          </div>
        </section>
      )}

      <section className="pad">
        <h3>Open backup or JSON index</h3>
        <form onSubmit={handleOpen} className="field-stack">
          <label>
            Backup (.casefolio) or JSON export
            <input
              type="file"
              accept=".casefolio,.json,application/json"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setError('');
              }}
            />
          </label>
          <label>
            Passphrase (leave empty for unencrypted JSON)
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Passphrase for encrypted .casefolio file"
              autoComplete="current-password"
            />
          </label>
          {error && <p className="warning">{error}</p>}
          <div className="action-row">
            <button type="submit" className="primary" disabled={busy}>
              <LockKeyhole /> {busy ? 'Decrypting…' : 'Open file'}
            </button>
            <button type="button" className="secondary" onClick={onStartEmpty}>
              <Plus /> Start empty
            </button>
          </div>
        </form>
      </section>

      <section className="pad">
        <small>
          All records and local attachments remain on this device inside IndexedDB. Encrypted
          backups use PBKDF2-SHA256 (600,000 iterations) and AES-256-GCM. Casefolio is an
          organization tool and does not provide legal advice.
        </small>
      </section>
    </div>
  );
}

function SaveCopyModal({ workspace, onClose, onSaved }) {
  const [pass1, setPass1] = useState('');
  const [pass2, setPass2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    if (pass1.length < 8) {
      setError('Use a passphrase of at least 8 characters.');
      return;
    }
    if (pass1 !== pass2) {
      setError('Passphrases do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const envelope = await encryptWorkspace(workspace, pass1);
      const slug = (workspace.matter?.title || 'matter')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      const filename = `${slug || 'casefolio'}-${new Date().toISOString().slice(0, 10)}.casefolio`;
      const result = await exportTextFile(filename, envelope, 'application/octet-stream');
      onSaved(
        result.method === 'share'
          ? `Shared encrypted copy: ${filename}`
          : `Saved encrypted copy: ${filename}`
      );
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to encrypt backup.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modalhead">
          <h3 className="fill">Save encrypted .casefolio copy</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        <p>
          Encrypts all {workspace.records.length} records and{' '}
          {Object.keys(workspace.files || {}).length} local attachments on-device using
          PBKDF2-SHA256 (600,000 iterations) and AES-256-GCM. There is no password reset or
          recovery.
        </p>
        <form onSubmit={handleSave} className="field-stack">
          <label>
            Passphrase
            <input
              type="password"
              value={pass1}
              onChange={(e) => setPass1(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
          <label>
            Confirm passphrase
            <input
              type="password"
              value={pass2}
              onChange={(e) => setPass2(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
          {error && <p className="warning">{error}</p>}
          <div className="action-row">
            <button type="submit" className="primary" disabled={busy}>
              <Download /> {busy ? 'Encrypting…' : isNativePlatform() ? 'Encrypt & share' : 'Encrypt & download'}
            </button>
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RecordEditorModal({ initial, allRecords, forums, files, onSave, onClose }) {
  const [draft, setDraft] = useState({ ...initial });
  const [attachFile, setAttachFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const kind = draft.kind;
  const statusOptions = STATUSES_BY_KIND[kind] || ALL_STATUSES;
  const tagOptions = TAGS_BY_KIND[kind];
  const issues = allRecords.filter((r) => r.kind === 'Issues');
  const evidence = allRecords.filter((r) => r.kind === 'Evidence' && r.id !== draft.id);

  function setField(patch) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function toggleLink(id) {
    setDraft((prev) => {
      const exists = prev.links.includes(id);
      return {
        ...prev,
        links: exists ? prev.links.filter((item) => item !== id) : [...prev.links, id]
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!draft.title.trim()) {
      setError('Title is required.');
      return;
    }
    if (draft.source && !/^https:\/\//.test(draft.source.trim())) {
      setError('Source URL must start with https://');
      return;
    }
    setBusy(true);
    setError('');
    try {
      let nextRecord = { ...draft, title: draft.title.trim(), source: draft.source?.trim() || undefined };
      let nextFiles = files;
      if (attachFile) {
        const res = await attachFileToRecord(nextRecord, attachFile, files);
        nextRecord = res.record;
        nextFiles = res.files;
      }
      onSave(nextRecord, nextFiles);
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save record.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modalhead">
          <h3 className="fill">{initial.title ? 'Edit record' : `Add ${SINGULAR_KIND[kind] || kind.toLowerCase()}`}</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="field-stack">
          <div className="field-grid">
            <label>
              Type
              <select
                value={draft.kind}
                onChange={(e) => {
                  const nextKind = e.target.value;
                  const allowed = STATUSES_BY_KIND[nextKind] || ALL_STATUSES;
                  const fallback = createRecord(nextKind).status;
                  setField({
                    kind: nextKind,
                    status: allowed.includes(draft.status) ? draft.status : fallback
                  });
                }}
              >
                {RECORD_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={draft.status}
                onChange={(e) => setField({ status: e.target.value })}
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Forum
              <select
                value={draft.forum}
                onChange={(e) => setField({ forum: e.target.value })}
              >
                {forums.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Date (ISO YYYY-MM-DD)
              <input
                type="date"
                value={draft.date || ''}
                onChange={(e) => setField({ date: e.target.value })}
              />
            </label>
          </div>

          <label>
            Title *
            <input
              type="text"
              required
              maxLength={500}
              value={draft.title}
              onChange={(e) => setField({ title: e.target.value })}
            />
          </label>

          <div className="field-grid">
            <label>
              Priority
              <select
                value={draft.priority || 'Normal'}
                onChange={(e) => setField({ priority: e.target.value })}
              >
                {['Normal', 'High'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            {tagOptions ? (
              <label>
                Tag
                <select
                  value={draft.tag || ''}
                  onChange={(e) => setField({ tag: e.target.value })}
                >
                  <option value="">Select…</option>
                  {tagOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Tag
                <input
                  type="text"
                  value={draft.tag || ''}
                  onChange={(e) => setField({ tag: e.target.value })}
                />
              </label>
            )}
          </div>

          {kind === 'Evidence' && (
            <div className="field-grid">
              <label>
                Bates / transcript reference
                <input
                  type="text"
                  value={draft.bates || ''}
                  onChange={(e) => setField({ bates: e.target.value })}
                />
              </label>
              <label>
                HTTPS source link (optional)
                <input
                  type="url"
                  placeholder="https://..."
                  value={draft.source || ''}
                  onChange={(e) => setField({ source: e.target.value })}
                />
              </label>
            </div>
          )}

          {(kind === 'Finances' || kind === 'Relationships') && (
            <div className="field-grid">
              <label>
                From / entity
                <input
                  type="text"
                  value={draft.from || ''}
                  onChange={(e) => setField({ from: e.target.value })}
                />
              </label>
              <label>
                To / counterparty
                <input
                  type="text"
                  value={draft.to || ''}
                  onChange={(e) => setField({ to: e.target.value })}
                />
              </label>
              {kind === 'Finances' && (
                <label>
                  Amount (USD)
                  <input
                    type="number"
                    step="any"
                    value={draft.amount ?? ''}
                    onChange={(e) =>
                      setField({
                        amount: e.target.value === '' ? undefined : Number(e.target.value)
                      })
                    }
                  />
                </label>
              )}
              <label>
                End date (optional)
                <input
                  type="date"
                  value={draft.end || ''}
                  onChange={(e) => setField({ end: e.target.value })}
                />
              </label>
            </div>
          )}

          {kind === 'Statements' && (
            <>
              <div className="field-grid">
                <label>
                  Subject / witness
                  <input
                    type="text"
                    value={draft.subject || ''}
                    onChange={(e) => setField({ subject: e.target.value })}
                  />
                </label>
                <label>
                  Fact / time period
                  <input
                    type="text"
                    value={draft.field || ''}
                    onChange={(e) => setField({ field: e.target.value })}
                  />
                </label>
                <label>
                  Asserted value
                  <input
                    type="text"
                    value={draft.value || ''}
                    onChange={(e) => setField({ value: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Exact quote (verified against linked Evidence text)
                <textarea
                  rows={3}
                  value={draft.quote || ''}
                  onChange={(e) => setField({ quote: e.target.value })}
                />
              </label>
            </>
          )}

          {kind === 'Rules' && (
            <div className="field-grid">
              <label>
                Trigger keyword
                <input
                  type="text"
                  placeholder="e.g. Service, Order, Complaint"
                  value={draft.field || ''}
                  onChange={(e) => setField({ field: e.target.value })}
                />
              </label>
              <label>
                Calendar-day offset
                <input
                  type="number"
                  step="1"
                  value={draft.days ?? ''}
                  onChange={(e) =>
                    setField({
                      days: e.target.value === '' ? undefined : Number(e.target.value)
                    })
                  }
                />
              </label>
            </div>
          )}

          {kind === 'Elements' && (
            <div className="field-grid">
              <label>
                Parent issue
                <select
                  value={draft.issue || ''}
                  onChange={(e) => setField({ issue: e.target.value })}
                >
                  <option value="">Select…</option>
                  {issues.map((issue) => (
                    <option key={issue.id} value={issue.id}>
                      {issue.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Proof status
                <select
                  value={draft.proof || 'Gap'}
                  onChange={(e) => setField({ proof: e.target.value })}
                >
                  {['Gap', 'Developing', 'Supported', 'Contested'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {kind === 'Preparation' && (
            <label>
              Word limit (optional for drafting check)
              <input
                type="number"
                min="0"
                value={draft.limit ?? ''}
                onChange={(e) =>
                  setField({
                    limit: e.target.value === '' ? undefined : Number(e.target.value)
                  })
                }
              />
            </label>
          )}

          <label>
            Notes
            <textarea
              rows={4}
              value={draft.note}
              onChange={(e) => setField({ note: e.target.value })}
            />
          </label>

          {kind === 'Evidence' && (
            <label>
              Indexed source text (used for quote verification)
              <textarea
                rows={4}
                value={draft.raw || ''}
                onChange={(e) => setField({ raw: e.target.value })}
                placeholder="Paste plain text excerpt or attach a .txt/.md/.csv/.eml/.ics file below"
              />
            </label>
          )}

          {kind === 'Evidence' && (
            <label>
              Attach local file (max 12 MB, SHA-256 verified)
              <input
                type="file"
                onChange={(e) => setAttachFile(e.target.files?.[0] || null)}
              />
              {draft.file && <small>Current attachment: {draft.file}</small>}
            </label>
          )}

          {evidence.length > 0 && (kind === 'Statements' || kind === 'Elements' || kind === 'Issues' || kind === 'Timeline') && (
            <div>
              <small>Link evidence records</small>
              <div className="chip-row">
                {evidence.slice(0, 20).map((ev) => (
                  <label key={ev.id} className="check">
                    <input
                      type="checkbox"
                      checked={draft.links.includes(ev.id)}
                      onChange={() => toggleLink(ev.id)}
                    />
                    <span>{ev.title || ev.file || ev.id.slice(0, 8)}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="bar">
            <label className="check">
              <input
                type="checkbox"
                checked={!!draft.binder}
                onChange={(e) => setField({ binder: e.target.checked })}
              />
              Include in Case Binder
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={!!draft.restricted}
                onChange={(e) => setField({ restricted: e.target.checked })}
              />
              Owner only
            </label>
          </div>

          {error && <p className="warning">{error}</p>}

          <div className="action-row">
            <button type="submit" className="primary" disabled={busy}>
              <Check /> {busy ? 'Saving…' : 'Save record'}
            </button>
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RecordDetailDrawer({ record, workspace, onEdit, onToggleBinder, onDelete, onOpen, onClose, toast }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const related = workspace.records.filter(
    (r) =>
      r.id !== record.id &&
      (record.links.includes(r.id) ||
        r.links.includes(record.id) ||
        record.issue === r.id ||
        r.issue === record.id)
  );

  async function handleDownloadAttachment() {
    const b64 = workspace.files?.[record.id];
    if (!b64) return;
    try {
      const bytes = base64ToBytes(b64);
      const res = await exportBinaryFile(record.file || `${record.id}.bin`, bytes);
      toast(res.method === 'share' ? `Shared ${record.file}` : `Downloaded ${record.file}`);
    } catch (err) {
      toast(err?.message || 'Unable to export attachment.');
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="drawer-card" onClick={(e) => e.stopPropagation()}>
        <div className="modalhead">
          <span className="kicker fill">{record.kind}</span>
          <button type="button" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        <h2>{record.title}</h2>
        <div className="bar">
          <span className={`pill ${record.status}`}>{record.status}</span>
          <small>
            {record.forum} · {formatDate(record.date)} {record.tag ? `· ${record.tag}` : ''}{' '}
            {record.restricted ? '· Owner only' : ''}
          </small>
        </div>

        {(record.bates || record.from || record.amount !== undefined || record.subject || record.field || record.days !== undefined) && (
          <p className="inset">
            {[
              record.bates && `Ref: ${record.bates}`,
              record.from && `${record.from}${record.to ? ` → ${record.to}` : ''}`,
              record.amount !== undefined && formatCurrency(record.amount),
              record.subject && `Subject: ${record.subject}`,
              record.field && `Field: ${record.field}`,
              record.value && `Value: ${record.value}`,
              record.days !== undefined && `Offset: ${record.days} days`
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}

        {record.note && <p className="copy">{record.note}</p>}
        {record.quote && <blockquote>“{record.quote}”</blockquote>}

        <div className="action-row">
          {record.blob && workspace.files?.[record.id] && (
            <button type="button" className="secondary" onClick={handleDownloadAttachment}>
              <Paperclip /> {record.file}
            </button>
          )}
          {record.source && (
            <a href={record.source} target="_blank" rel="noreferrer" className="link">
              <Link2 /> Open source URL
            </a>
          )}
        </div>

        {record.hash && (
          <p className="hash">
            <small>SHA-256</small>
            <span className="mono">{record.hash}</span>
          </p>
        )}

        {record.raw && (
          <details open>
            <summary>Indexed source text</summary>
            <pre>{record.raw}</pre>
          </details>
        )}

        {related.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <h3>Linked records ({related.length})</h3>
            {related.map((item) => (
              <div key={item.id} className="line">
                <button type="button" className="left fill" onClick={() => onOpen(item)}>
                  <strong>{item.title}</strong>
                  <small>
                    {item.kind} · {item.status} · {formatDate(item.date)}
                  </small>
                </button>
                <ChevronRight />
              </div>
            ))}
          </div>
        )}

        <div className="action-row">
          <button type="button" className="primary" onClick={() => onEdit(record)}>
            <Pencil /> Edit
          </button>
          <button type="button" className="secondary" onClick={() => onToggleBinder(record)}>
            <BookMarked /> {record.binder ? 'Remove from binder' : 'Add to binder'}
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              className="danger"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          ) : (
            <>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  onDelete(record.id);
                  onClose();
                }}
              >
                Confirm delete
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [workspace, setWorkspace] = useState(null);
  const [savedLocal, setSavedLocal] = useState(null);
  const [page, setPage] = useState('Overview');
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [draftIds, setDraftIds] = useState([]);
  const [draftTargetId, setDraftTargetId] = useState('');
  const [finDateCutoff, setFinDateCutoff] = useState('');
  const [csvText, setCsvText] = useState('');
  const [importFormat, setImportFormat] = useState('Docket');
  const [importForum, setImportForum] = useState('General');
  const [importPayload, setImportPayload] = useState('');
  const [importPreview, setImportPreview] = useState([]);
  const [importFiles, setImportFiles] = useState({});
  const [importError, setImportError] = useState('');
  const [matterDraft, setMatterDraft] = useState(null);
  const [forumsText, setForumsText] = useState('');
  const searchRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    loadWorkspaceLocal()
      .then((ws) => {
        if (ws && Array.isArray(ws.records)) setSavedLocal(ws);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!workspace) return;
    saveWorkspaceLocal(workspace).catch(() => {});
    setMatterDraft(workspace.matter);
    setForumsText((workspace.matter?.forums || DEFAULT_FORUMS).join(', '));
  }, [workspace]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function toast(msg) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3600);
  }

  function mutateWorkspace(updater, logAction) {
    setWorkspace((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      return {
        ...next,
        rev: (prev.rev || 0) + 1,
        log: logAction
          ? [{ actor: prev.matter?.ownerName || 'Owner', at: new Date().toISOString(), action: logAction }, ...(prev.log || [])].slice(0, 300)
          : next.log || []
      };
    });
  }

  function saveRecord(record, nextFiles) {
    mutateWorkspace(
      (prev) => {
        const exists = prev.records.findIndex((r) => r.id === record.id);
        const records = [...prev.records];
        if (exists < 0) records.unshift(record);
        else records[exists] = record;
        return {
          ...prev,
          records,
          files: nextFiles || prev.files
        };
      },
      `Saved ${record.kind}: ${record.title}`
    );
    toast(`Saved "${record.title}"`);
    if (selected?.id === record.id) setSelected(record);
  }

  function deleteRecord(id) {
    const target = workspace.records.find((r) => r.id === id);
    mutateWorkspace(
      (prev) => {
        const files = { ...prev.files };
        delete files[id];
        return {
          ...prev,
          records: prev.records
            .filter((r) => r.id !== id)
            .map((r) => ({
              ...r,
              links: Array.isArray(r.links) ? r.links.filter((linkId) => linkId !== id) : [],
              issue: r.issue === id ? undefined : r.issue
            })),
          files
        };
      },
      `Deleted ${target?.kind || 'record'}: ${target?.title || id}`
    );
    toast('Record deleted');
  }

  function toggleBinder(record) {
    saveRecord({ ...record, binder: !record.binder });
  }

  function openNew(kind, overrides = {}) {
    setEditing(createRecord(kind, overrides));
  }

  const records = workspace?.records || [];
  const forums = workspace?.matter?.forums?.length ? workspace.matter.forums : DEFAULT_FORUMS;
  const discrepancies = useMemo(() => findDiscrepancies(records), [records]);
  const financialSignals = useMemo(() => traceFinancialSignals(records), [records]);
  const ruleDeadlines = useMemo(() => computeRuleDeadlines(records), [records]);

  const filtered = (list) => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((r) =>
      [r.title, r.note, r.tag, r.forum, r.bates, r.from, r.to, r.subject, r.field, r.value, r.quote]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  };

  if (!workspace) {
    return (
      <WelcomeScreen
        savedWorkspace={savedLocal}
        onResumeSaved={() => {
          setWorkspace(savedLocal);
          toast('Resumed local workspace');
        }}
        onDiscardSaved={async () => {
          await clearWorkspaceLocal();
          setSavedLocal(null);
          toast('Cleared saved local copy');
        }}
        onStartEmpty={() => {
          const fresh = createEmptyWorkspace();
          setWorkspace(fresh);
          toast('Started a new local workspace');
        }}
        onOpenFile={(ws, unencrypted) => {
          setWorkspace(ws);
          toast(unencrypted ? 'Opened JSON index (use Save copy to encrypt)' : 'Decrypted .casefolio workspace');
        }}
      />
    );
  }

  const byKind = (kind) => records.filter((r) => r.kind === kind);
  const evidenceList = byKind('Evidence');
  const verifiedCount = evidenceList.filter((r) => r.status === 'Verified').length;
  const openTasks = byKind('Tasks').filter((r) => r.status !== 'Done');
  const verifiedPct = evidenceList.length ? Math.round((verifiedCount / evidenceList.length) * 100) : 0;

  async function handleExportPlainJson() {
    const copy = { ...workspace, files: {} };
    const filename = `casefolio-index-${new Date().toISOString().slice(0, 10)}.json`;
    const res = await exportTextFile(filename, JSON.stringify(copy, null, 2), 'application/json');
    toast(res.method === 'share' ? `Shared ${filename}` : `Exported ${filename}`);
  }

  async function handleDownloadExcerpts(text) {
    const filename = `casefolio-excerpts-${new Date().toISOString().slice(0, 10)}.txt`;
    const res = await exportTextFile(filename, text, 'text/plain');
    toast(res.method === 'share' ? `Shared ${filename}` : `Downloaded ${filename}`);
  }

  function handlePreviewImport() {
    try {
      const items = parseJsonImport(importPayload, importFormat, importForum, records);
      if (!items.length) throw new Error('No new records found (duplicates skipped).');
      setImportPreview(items);
      setImportError('');
    } catch (err) {
      setImportPreview([]);
      setImportError(err?.message || 'Import check failed.');
    }
  }

  async function handleNativeFilePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setImportError('File exceeds 12 MB limit.');
      return;
    }
    try {
      const isTextMeta = /\.(eml|ics|txt|md|csv)$/i.test(file.name);
      const previewText = isTextMeta ? await file.text() : '';
      const meta = parseNativeFileMeta(file.name, previewText, importForum);
      const { record, files } = await attachFileToRecord(meta, file, {});
      setImportPreview([record]);
      setImportFiles(files);
      setImportError('');
    } catch (err) {
      setImportPreview([]);
      setImportFiles({});
      setImportError(err?.message || 'Unable to read selected file.');
    }
  }

  function commitImport() {
    if (!importPreview.length) return;
    mutateWorkspace(
      (prev) => ({
        ...prev,
        records: [...importPreview, ...prev.records],
        files: { ...(prev.files || {}), ...importFiles }
      }),
      `Imported ${importPreview.length} record(s)`
    );
    toast(`Imported ${importPreview.length} record(s)`);
    setImportPreview([]);
    setImportFiles({});
    setImportPayload('');
  }

  function handleCsvImport() {
    try {
      const parsed = parseTransactionsCsv(csvText);
      mutateWorkspace(
        (prev) => ({ ...prev, records: [...parsed, ...prev.records] }),
        `Imported ${parsed.length} transaction(s) from CSV`
      );
      setCsvText('');
      toast(`Imported ${parsed.length} financial transaction(s)`);
    } catch (err) {
      toast(err?.message || 'CSV import failed');
    }
  }

  function renderRecordRows(items, emptyText) {
    const visible = filtered(items);
    if (!visible.length) {
      return <p className="empty">{emptyText || 'No records match your current view.'}</p>;
    }
    return (
      <section>
        {visible.map((item) => (
          <div key={item.id} className="record-row">
            <button type="button" className="left fill" onClick={() => setSelected(item)}>
              <strong>{item.title}</strong>
              <small>
                {item.kind} · {item.forum} · {formatDate(item.date)}
                {item.bates ? ` · ${item.bates}` : ''}
                {item.amount !== undefined ? ` · ${formatCurrency(item.amount)}` : ''}
                {item.file ? ` · ${item.file}` : ''}
              </small>
            </button>
            <div className="status-bar">
              {item.priority === 'High' && <span className="pill High">High</span>}
              <span className={`pill ${item.status}`}>{item.status}</span>
            </div>
          </div>
        ))}
      </section>
    );
  }

  function renderPage() {
    if (page === 'Overview') {
      return (
        <>
          <div className="hero">
            <CourthouseArt />
            <div className="heroText">
              <span className="kicker">
                {workspace.matter?.practiceArea || 'CASE WORKSPACE'} · REV {workspace.rev || 0}
              </span>
              <h1>{workspace.matter?.title || 'Untitled Matter'}</h1>
              <p>Active phase: {PHASES[workspace.phase || 0]}</p>
            </div>
          </div>

          <div className="stats">
            <section className="pad">
              <small>Evidence items</small>
              <strong>{evidenceList.length}</strong>
              <small>{verifiedCount} verified</small>
            </section>
            <section className="pad">
              <small>Open tasks</small>
              <strong>{openTasks.length}</strong>
              <small>{byKind('Tasks').length} total</small>
            </section>
            <section className="pad">
              <small>Discrepancies</small>
              <strong>{discrepancies.length}</strong>
              <small>Statement conflict pairs</small>
            </section>
            <section className="pad">
              <small>Rule deadlines</small>
              <strong>{ruleDeadlines.length}</strong>
              <small>{byKind('Calendar').length} calendar entries</small>
            </section>
          </div>

          <div className="grid">
            <section className="pad">
              <div className="cardhead">
                <h3>Evidence verification</h3>
                <button type="button" className="link" onClick={() => setPage('Evidence')}>
                  View library
                </button>
              </div>
              <div className="donutarea">
                <div className="donut">
                  <span
                    style={{
                      width: 110,
                      height: 110,
                      borderRadius: '50%',
                      background: `conic-gradient(#086f63 ${verifiedPct}%, #dfe5e8 0)`,
                      display: 'grid',
                      placeItems: 'center'
                    }}
                  >
                    <span
                      style={{
                        width: 78,
                        height: 78,
                        borderRadius: '50%',
                        background: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 600
                      }}
                    >
                      {verifiedPct}%
                    </span>
                  </span>
                </div>
                <div>
                  <p>
                    {verifiedCount} of {evidenceList.length} evidence records verified.
                  </p>
                  <div className="action-row">
                    <button type="button" className="primary" onClick={() => openNew('Evidence')}>
                      <Plus /> Add evidence
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section className="pad">
              <div className="cardhead">
                <h3>Upcoming rule deadlines</h3>
                <button type="button" className="link" onClick={() => setPage('Calendar')}>
                  Open calendar
                </button>
              </div>
              {ruleDeadlines.length === 0 ? (
                <p className="inset">
                  No computed deadlines yet. Add Court rules with day offsets and trigger keywords.
                </p>
              ) : (
                ruleDeadlines.slice(0, 5).map((item, idx) => (
                  <div key={`${item.rule.id}-${item.trigger.id}-${idx}`} className="line">
                    <div className="fill">
                      <strong>{item.rule.title}</strong>
                      <small>
                        From {item.trigger.title} ({formatDate(item.trigger.date)})
                      </small>
                    </div>
                    <span className="pill Unconfirmed">{formatDate(item.date)}</span>
                  </div>
                ))
              )}
            </section>
          </div>
        </>
      );
    }

    if (page === 'Proof map') {
      const issues = byKind('Issues');
      const elements = byKind('Elements');
      return (
        <>
          <div className="bar noPrint">
            <p className="fill">
              Claim and defense checklists by forum. Proof status reflects linked evidence and manual review.
            </p>
            <button type="button" className="primary" onClick={() => openNew('Issues')}>
              <Plus /> Add issue
            </button>
          </div>
          {!issues.length && <p className="empty">No issues mapped yet. Add an issue to start building your proof map.</p>}
          {issues.map((issue) => {
            const issueElements = elements.filter((el) => el.issue === issue.id);
            return (
              <section key={issue.id} className="pad">
                <div className="cardhead">
                  <button type="button" onClick={() => setSelected(issue)}>
                    <h3>{issue.title}</h3>
                  </button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => openNew('Elements', { issue: issue.id, forum: issue.forum })}
                  >
                    <Plus /> Element
                  </button>
                </div>
                {!issueElements.length ? (
                  <p className="inset">No elements mapped. Confirm the governing legal elements.</p>
                ) : (
                  issueElements.map((el) => {
                    const linkedEv = evidenceList.filter((ev) => el.links.includes(ev.id));
                    const statusLabel =
                      linkedEv.length && el.proof === 'Supported' && linkedEv.some((ev) => ev.status === 'Verified')
                        ? 'Verified'
                        : linkedEv.length
                          ? 'Review'
                          : 'Disputed';
                    return (
                      <div key={el.id} className="line">
                        <button type="button" className="left fill" onClick={() => setSelected(el)}>
                          <strong>{el.title}</strong>
                          <small>
                            {el.tag || 'Element'} · {linkedEv.length} linked evidence item(s)
                          </small>
                        </button>
                        <span className={`pill ${statusLabel}`}>{el.proof || 'Gap'}</span>
                      </div>
                    );
                  })
                )}
              </section>
            );
          })}
        </>
      );
    }

    if (page === 'Radar') {
      return (
        <>
          <div className="bar noPrint">
            <p className="fill">
              Matches structured statements with the same subject and fact period but differing values.
            </p>
            <button type="button" className="primary" onClick={() => openNew('Statements')}>
              <Plus /> Compare statement
            </button>
          </div>
          {!discrepancies.length && (
            <p className="empty">
              No conflicting structured values found. Add two statements with the same subject and field.
            </p>
          )}
          {discrepancies.map(([a, b], idx) => (
            <section key={`${a.id}-${b.id}-${idx}`} className="pad">
              <div className="cardhead">
                <h3>
                  {a.subject} · {a.field}
                </h3>
                <span className="pill Normal">Review lead</span>
              </div>
              <div className="grid">
                {[a, b].map((stmt) => (
                  <button
                    key={stmt.id}
                    type="button"
                    className="left pad"
                    style={{ border: '1px solid var(--line)', borderRadius: 8 }}
                    onClick={() => setSelected(stmt)}
                  >
                    <small>{formatDate(stmt.date)} · {stmt.title}</small>
                    <strong>{stmt.value}</strong>
                    {stmt.quote && <blockquote>“{stmt.quote}”</blockquote>}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      );
    }

    if (page === 'Finances') {
      const finRows = byKind('Finances');
      const relRows = byKind('Relationships');
      const edges = [...finRows, ...relRows].filter(
        (r) => r.from && r.to && (!finDateCutoff || (r.date && r.date <= finDateCutoff))
      );
      const entities = [...new Set(edges.flatMap((r) => [r.from, r.to]))];
      const totalByTag = (tag) =>
        finRows
          .filter((r) => r.tag === tag)
          .reduce((acc, r) => acc + Math.round(100 * (r.amount || 0)), 0) / 100;

      const nodePos = (name) => {
        const idx = entities.indexOf(name);
        const angle = (2 * Math.PI * idx) / Math.max(entities.length, 1);
        return { x: 220 + 140 * Math.cos(angle), y: 130 + 86 * Math.sin(angle) };
      };

      return (
        <>
          <div className="grid">
            {['Charge', 'Transfer'].map((tag) => (
              <section key={tag} className="pad">
                <small>Recorded {tag.toLowerCase()}s · all dates</small>
                <h2>{formatCurrency(totalByTag(tag))}</h2>
                <small>Review totals only. Not a damages determination.</small>
              </section>
            ))}
          </div>

          <section className="pad">
            <div className="cardhead">
              <h3>Entity & payment map</h3>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '.85rem' }}>
                As of date
                <input
                  type="date"
                  value={finDateCutoff}
                  onChange={(e) => setFinDateCutoff(e.target.value)}
                />
              </label>
            </div>
            {entities.length < 2 ? (
              <p className="inset">Add Finances or Relationships records with From and To fields to draw the graph.</p>
            ) : (
              <svg viewBox="0 0 440 265" className="svg-map" aria-label="Entity and payment map">
                <defs>
                  <marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
                    <path d="M0,0 L9,4.5 L0,9 Z" fill="#086f63" />
                  </marker>
                </defs>
                {edges.map((edge) => {
                  const p1 = nodePos(edge.from);
                  const p2 = nodePos(edge.to);
                  const dx = p2.x - p1.x;
                  const dy = p2.y - p1.y;
                  const len = Math.hypot(dx, dy) || 1;
                  const pad = 21;
                  const x1 = p1.x + (dx / len) * pad;
                  const y1 = p1.y + (dy / len) * pad;
                  const x2 = p2.x - (dx / len) * pad;
                  const y2 = p2.y - (dy / len) * pad;
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2 - 7;
                  return (
                    <g key={edge.id}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#086f63"
                        strokeWidth="1.8"
                        markerEnd="url(#arrow)"
                        opacity="0.82"
                      />
                      {edge.amount !== undefined && (
                        <text x={mx} y={my} textAnchor="middle" fontSize="10" fill="#086f63" fontWeight="600">
                          {formatCurrency(edge.amount)}
                        </text>
                      )}
                    </g>
                  );
                })}
                {entities.map((name) => {
                  const p = nodePos(name);
                  return (
                    <g key={name} transform={`translate(${p.x}, ${p.y})`}>
                      <circle r="18" fill="#10292e" />
                      <text y="32" textAnchor="middle" fontSize="11" fill="#1a2c36">
                        {name.slice(0, 18)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </section>

          {financialSignals.length > 0 && (
            <section className="pad">
              <h3>Automated tracing signals ({financialSignals.length})</h3>
              {financialSignals.map((sig, i) => (
                <div key={i} className="line">
                  <div className="fill">
                    <strong>{sig.msg}</strong>
                    <small>{sig.chain.map((c) => c.title || `${c.from} → ${c.to}`).join(' → ')}</small>
                  </div>
                </div>
              ))}
            </section>
          )}

          <section className="pad">
            <h3>Import bank / trustee CSV</h3>
            <p className="inset">Headers: <code>date,from,to,amount,description</code> (1–100 rows)</p>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'date,from,to,amount,description\n2026-01-15,Account A,Account B,12500,Wire transfer'}
            />
            <div className="action-row">
              <button type="button" className="primary" onClick={handleCsvImport} disabled={!csvText.trim()}>
                <Inbox /> Import transactions
              </button>
              <button type="button" className="secondary" onClick={() => openNew('Finances')}>
                <Plus /> Add financial record
              </button>
            </div>
          </section>

          {renderRecordRows(finRows, 'No financial records yet.')}
        </>
      );
    }

    if (page === 'Workflow') {
      const currentPhase = workspace.phase || 0;
      const items = PHASE_CHECKLISTS[currentPhase] || [];
      return (
        <>
          <section className="pad">
            <h3>Active litigation phase</h3>
            <div className="chip-row" style={{ marginTop: 10 }}>
              {PHASES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  className={idx === currentPhase ? 'primary' : 'secondary'}
                  onClick={() => mutateWorkspace((prev) => ({ ...prev, phase: idx }), `Set phase to ${label}`)}
                >
                  {idx + 1}. {label}
                </button>
              ))}
            </div>
          </section>
          <section className="pad">
            <h3>{PHASES[currentPhase]} checklist</h3>
            {items.map((text, idx) => {
              const key = `${currentPhase}:${idx}`;
              const checked = !!workspace.checks?.[key];
              return (
                <label key={key} className="check" style={{ padding: '8px 0' }}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      mutateWorkspace((prev) => ({
                        ...prev,
                        checks: { ...(prev.checks || {}), [key]: !checked }
                      }))
                    }
                  />
                  <span style={{ textDecoration: checked ? 'line-through' : 'none' }}>{text}</span>
                </label>
              );
            })}
          </section>
        </>
      );
    }

    if (page === 'Drafting') {
      const eligible = byKind('Statements').filter((stmt) => {
        const match = findMatchingSource(stmt, evidenceList);
        return (
          match &&
          match.status === 'Verified' &&
          match.bates?.trim() &&
          match.blob &&
          /\.(txt|md|csv|eml|ics)$/i.test(match.file || '')
        );
      });
      const chosen = eligible
        .filter((s) => draftIds.includes(s.id))
        .map((s) => {
          const ev = findMatchingSource(s, evidenceList);
          return `“${s.quote}” [${ev.bates} · ${ev.file}]`;
        });
      const sheet = chosen.join('\n\n');
      const wordCount = sheet ? sheet.split(/\s+/).length : 0;
      const target = byKind('Preparation').find((p) => p.id === draftTargetId);
      const overLimit = target?.limit && wordCount > target.limit;

      return (
        <section className="pad">
          <h3>Build a cited excerpt sheet</h3>
          <p>
            Select exact quotations from verified, indexed source files with a Bates or transcript
            reference. Unmatched text is excluded.
          </p>
          <div className="field-grid">
            <label>
              Target brief / limit (optional)
              <select value={draftTargetId} onChange={(e) => setDraftTargetId(e.target.value)}>
                <option value="">None</option>
                {byKind('Preparation').map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.limit ? `(${p.limit} words)` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!eligible.length ? (
            <p className="inset">
              No verified exact-match statements yet. Add a Statement linked to a Verified Evidence
              text file with a Bates reference and exact quote.
            </p>
          ) : (
            eligible.map((s) => (
              <label key={s.id} className="check" style={{ padding: '6px 0' }}>
                <input
                  type="checkbox"
                  checked={draftIds.includes(s.id)}
                  onChange={() =>
                    setDraftIds((prev) =>
                      prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                    )
                  }
                />
                <span>
                  {s.title} — “{s.quote?.slice(0, 80)}”
                </span>
              </label>
            ))
          )}
          <div className="action-row">
            <span className={overLimit ? 'pill High' : 'pill Normal'}>
              {wordCount} words{target?.limit ? ` / ${target.limit}` : ''}
            </span>
            <button
              type="button"
              className="primary"
              disabled={!sheet}
              onClick={() => handleDownloadExcerpts(sheet)}
            >
              <Download /> Download cited excerpts
            </button>
          </div>
          {sheet && <pre style={{ marginTop: 12 }}>{sheet}</pre>}
        </section>
      );
    }

    if (page === 'Binder') {
      const items = records.filter((r) => r.binder);
      return (
        <>
          <div className="bar noPrint">
            <p className="fill">
              Add records from their detail drawers. Review privacy and privilege before printing.
            </p>
            {items.length > 0 && (
              <button type="button" className="secondary" onClick={() => window.print()}>
                <Printer /> Print binder
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="empty">Your case binder is empty.</p>
          ) : (
            items.map((item, idx) => (
              <section key={item.id} className="pad">
                <small>
                  {idx + 1} · {item.kind} · {formatDate(item.date)} · {item.status}
                </small>
                <h3 onClick={() => setSelected(item)} style={{ cursor: 'pointer' }}>
                  {item.title}
                </h3>
                {item.note && <p className="copy">{item.note}</p>}
              </section>
            ))
          )}
        </>
      );
    }

    if (page === 'Imports') {
      const isNative = importFormat === 'Native file';
      return (
        <section className="pad">
          <h3>Review an export</h3>
          <p>
            Imports start as owner-only records requiring review. Existing import identifiers are
            skipped automatically.
          </p>
          <div className="field-grid">
            <label>
              Format
              <select
                value={importFormat}
                onChange={(e) => {
                  setImportFormat(e.target.value);
                  setImportPreview([]);
                  setImportFiles({});
                  setImportError('');
                }}
              >
                {['Docket', 'Production', 'Research', 'Native file'].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Forum
              <select
                value={importForum}
                onChange={(e) => {
                  setImportForum(e.target.value);
                  setImportPreview([]);
                }}
              >
                {forums.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {isNative ? (
            <label style={{ display: 'block', marginTop: 12 }}>
              Choose .eml, .ics, PDF, or text file (headers indexed locally)
              <input type="file" onChange={handleNativeFilePick} />
            </label>
          ) : (
            <div className="field-stack" style={{ marginTop: 12 }}>
              <label>
                Paste {importFormat} JSON array (1–100 entries)
                <textarea
                  rows={6}
                  value={importPayload}
                  onChange={(e) => setImportPayload(e.target.value)}
                  placeholder='[{"title": "Complaint", "date_filed": "2026-01-10", "description": "..."}]'
                />
              </label>
              <div className="action-row">
                <button type="button" className="secondary" onClick={handlePreviewImport}>
                  Preview import
                </button>
              </div>
            </div>
          )}
          {importError && <p className="warning">{importError}</p>}
          {importPreview.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3>Preview ({importPreview.length} new record(s))</h3>
              {importPreview.map((r) => (
                <div key={r.id} className="line">
                  <div className="fill">
                    <strong>{r.title}</strong>
                    <small>
                      {r.kind} · {r.forum} · {formatDate(r.date)}
                    </small>
                  </div>
                </div>
              ))}
              <div className="action-row">
                <button type="button" className="primary" onClick={commitImport}>
                  <Check /> Import records
                </button>
              </div>
            </div>
          )}
        </section>
      );
    }

    if (page === 'Calendar') {
      return (
        <>
          <div className="bar noPrint">
            <p className="fill">Calendar records and automated deadlines calculated from Court rules.</p>
            <button type="button" className="primary" onClick={() => openNew('Calendar')}>
              <Plus /> Add deadline
            </button>
          </div>
          {ruleDeadlines.length > 0 && (
            <section className="pad">
              <h3>Computed rule deadlines</h3>
              {ruleDeadlines.map((d, i) => (
                <div key={`${d.rule.id}-${d.trigger.id}-${i}`} className="line">
                  <div className="fill">
                    <strong>{d.rule.title}</strong>
                    <small>
                      Trigger: {d.trigger.title} ({formatDate(d.trigger.date)}) + {d.rule.days} days
                    </small>
                  </div>
                  <span className="pill Unconfirmed">{formatDate(d.date)}</span>
                </div>
              ))}
            </section>
          )}
          {renderRecordRows(byKind('Calendar'), 'No calendar entries yet.')}
        </>
      );
    }

    if (page === 'More') {
      return (
        <div className="grid">
          {MORE_TOOL_ITEMS.map(([key, Icon, desc]) => (
            <section key={key} className="pad">
              <button type="button" className="left fill" onClick={() => setPage(key)}>
                <div className="bar">
                  <Icon />
                  <h3>{PAGE_TITLES[key]}</h3>
                </div>
                <small>{desc}</small>
              </button>
            </section>
          ))}
        </div>
      );
    }

    if (page === 'Settings') {
      const m = matterDraft || workspace.matter;
      return (
        <>
          <section className="pad">
            <h3>Matter configuration</h3>
            <form
              className="field-stack"
              onSubmit={(e) => {
                e.preventDefault();
                mutateWorkspace(
                  (prev) => ({
                    ...prev,
                    matter: {
                      title: m.title.trim() || 'Untitled Matter',
                      practiceArea: m.practiceArea.trim() || 'Civil Litigation',
                      ownerName: m.ownerName.trim() || 'Case Owner',
                      forums: (() => {
                        const parsed = forumsText.split(',').map((s) => s.trim()).filter(Boolean);
                        return parsed.length ? parsed : [...DEFAULT_FORUMS];
                      })()
                    }
                  }),
                  'Updated matter configuration'
                );
                toast('Matter settings saved');
              }}
            >
              <div className="field-grid">
                <label>
                  Matter title
                  <input
                    type="text"
                    value={m.title}
                    onChange={(e) => setMatterDraft({ ...m, title: e.target.value })}
                  />
                </label>
                <label>
                  Practice area
                  <input
                    type="text"
                    value={m.practiceArea}
                    onChange={(e) => setMatterDraft({ ...m, practiceArea: e.target.value })}
                  />
                </label>
                <label>
                  Owner display name
                  <input
                    type="text"
                    value={m.ownerName}
                    onChange={(e) => setMatterDraft({ ...m, ownerName: e.target.value })}
                  />
                </label>
                <label>
                  Forums (comma-separated)
                  <input
                    type="text"
                    value={forumsText}
                    onChange={(e) => setForumsText(e.target.value)}
                    placeholder="General, Federal, State, Arbitration"
                  />
                </label>
              </div>
              <div className="action-row">
                <button type="submit" className="primary">
                  <Check /> Save settings
                </button>
              </div>
            </form>
          </section>

          <section className="pad">
            <h3>Offline storage & backups</h3>
            <p>
              Data auto-saves locally inside IndexedDB on this device. Use Save copy to create an
              encrypted <code>.casefolio</code> archive containing all notes and local attachments.
              Casefolio makes zero network requests.
            </p>
            <div className="action-row">
              <button type="button" className="primary" onClick={() => setShowSaveModal(true)}>
                <LockKeyhole /> Save encrypted copy
              </button>
              <button type="button" className="secondary" onClick={handleExportPlainJson}>
                <Download /> Export plaintext JSON index
              </button>
              <button
                type="button"
                className="danger"
                onClick={async () => {
                  await clearWorkspaceLocal();
                  setSavedLocal(null);
                  setWorkspace(null);
                }}
              >
                <RotateCcw /> Close & clear local cache
              </button>
            </div>
          </section>

          <section className="pad">
            <h3>Recent changes ({(workspace.log || []).length})</h3>
            {!(workspace.log || []).length ? (
              <p className="inset">No logged changes yet.</p>
            ) : (
              workspace.log.slice(0, 20).map((entry, idx) => (
                <div key={idx} className="line">
                  <div className="fill">
                    <strong>{entry.action}</strong>
                    <small>
                      {entry.actor} · {new Date(entry.at).toLocaleString()}
                    </small>
                  </div>
                </div>
              ))
            )}
          </section>
        </>
      );
    }

    // Standard list page for any RECORD_KINDS value
    const kindItems = byKind(page);
    return (
      <>
        <div className="bar noPrint">
          <p className="fill">
            {kindItems.length} {page.toLowerCase()} record(s).
          </p>
          <button type="button" className="primary" onClick={() => openNew(page)}>
            <Plus /> Add {SINGULAR_KIND[page] || page.toLowerCase()}
          </button>
        </div>
        {renderRecordRows(kindItems, `No ${page.toLowerCase()} records yet.`)}
      </>
    );
  }

  return (
    <div className="app">
      {menuOpen && <div className="scrim show" onClick={() => setMenuOpen(false)} />}
      <aside className={menuOpen ? 'show' : ''}>
        <div className="brand">
          <Scale />
          <span>Casefolio</span>
        </div>
        <div className="scroll">
          {NAV_GROUPS.map(([groupTitle, items]) => (
            <div key={groupTitle} className="group">
              <div className="cap">{groupTitle}</div>
              {items.map(([key, Icon]) => (
                <button
                  key={key}
                  type="button"
                  className={page === key ? 'active' : ''}
                  onClick={() => {
                    setPage(key);
                    setMenuOpen(false);
                  }}
                >
                  <Icon />
                  <span>{key}</span>
                  {key === 'Radar' && discrepancies.length > 0 && <em>{discrepancies.length}</em>}
                </button>
              ))}
            </div>
          ))}
        </div>
        <button
          type="button"
          className="profile"
          onClick={() => {
            setPage('Settings');
            setMenuOpen(false);
          }}
        >
          <b>{(workspace.matter?.ownerName || 'CO').slice(0, 2).toUpperCase()}</b>
          <div className="left fill">
            <span>{workspace.matter?.ownerName || 'Case Owner'}</span>
            <small>Offline · Rev {workspace.rev || 0}</small>
          </div>
          <Settings2 />
        </button>
      </aside>

      <div className="body">
        <header>
          <button
            type="button"
            className="hamb"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            <Menu />
          </button>
          <div className="crumb">
            <span>Casefolio</span>
            <ChevronRight />
            <strong>{PAGE_TITLES[page] || page}</strong>
          </div>
          <label className="search">
            <Search />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search records (Ctrl+K)"
            />
          </label>
          <button
            type="button"
            className="primary saveBtn"
            onClick={() => setShowSaveModal(true)}
          >
            <LockKeyhole />
            <span>Save copy</span>
          </button>
        </header>

        <main>
          <div className="heading">
            <div className="fill">
              <span className="kicker">{workspace.matter?.title || 'Untitled Matter'}</span>
              <h2>{PAGE_TITLES[page] || page}</h2>
            </div>
            <button type="button" className="secondary noPrint" onClick={() => openNew('Evidence')}>
              <Plus /> Add record
            </button>
          </div>
          {renderPage()}
        </main>
      </div>

      {selected && (
        <RecordDetailDrawer
          record={selected}
          workspace={workspace}
          onOpen={(item) => setSelected(item)}
          onEdit={(item) => {
            setSelected(null);
            setEditing(item);
          }}
          onToggleBinder={toggleBinder}
          onDelete={deleteRecord}
          onClose={() => setSelected(null)}
          toast={toast}
        />
      )}

      {editing && (
        <RecordEditorModal
          initial={editing}
          allRecords={records}
          forums={forums}
          files={workspace.files || {}}
          onSave={saveRecord}
          onClose={() => setEditing(null)}
        />
      )}

      {showSaveModal && (
        <SaveCopyModal
          workspace={workspace}
          onClose={() => setShowSaveModal(false)}
          onSaved={(msg) => toast(msg)}
        />
      )}

      {toastMsg && (
        <div className="toast show" role="status">
          <CircleCheck />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
