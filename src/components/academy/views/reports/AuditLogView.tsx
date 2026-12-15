import React, { useCallback, useEffect, useState } from 'react';
import { reportsService } from '../../../../services/reports.service';
import type { AuditEntry, AuditQuery } from '../../../../services/reports.service';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, inputStyle, labelStyle } from '../courses/courseStyles';

/**
 * Read-only audit log: who did what, to what, and when. Admin and Super Admin only (owner decision).
 * Entries cannot be changed or deleted from the admin app.
 */

const ACTION_GROUPS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All actions' },
  { value: 'admin.payment', label: 'Payments' },
  { value: 'admin.tuition_payment_terms', label: 'Tuition payment terms' },
  { value: 'admin.provider', label: 'Course providers' },
  { value: 'admin.course', label: 'Courses' },
  { value: 'admin.institution', label: 'Institutions' },
  { value: 'admin.user', label: 'User accounts' },
  { value: 'admin.live_class', label: 'Live classes' },
  { value: 'admin.tuition_program', label: 'Tuition programmes' },
  { value: 'admin.request', label: 'Other admin changes' },
  { value: 'payment.', label: 'Payment processing (system)' },
  { value: 'auth.', label: 'Sign-in and passwords' },
];

const fmtDetails = (d: Record<string, unknown> | null) => {
  if (!d) return '';
  return Object.entries(d)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' · ');
};

export const AuditLogView: React.FC = () => {
  const [draft, setDraft] = useState<AuditQuery>({});
  const [query, setQuery] = useState<AuditQuery>({});
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: AuditEntry[]; total: number; limit: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await reportsService.auditLogs({ ...query, page, limit: 50 }));
    } catch (err: any) {
      setError(err.message || 'Could not load the audit log.');
    } finally {
      setLoading(false);
    }
  }, [query, page]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const set = (k: keyof AuditQuery) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Audit log</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            A permanent record of sensitive actions: approvals, status changes, course changes, screenshot views, sign-ins. It cannot be edited.
          </p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setQuery({ ...draft }); setPage(1); }}
        style={{ padding: '12px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10, borderBottom: '1px solid #E2E8F0', alignItems: 'end' }}
      >
        <div>
          <label htmlFor="audit-action" style={labelStyle}>Action</label>
          <select id="audit-action" value={draft.action || ''} onChange={set('action')} style={inputStyle}>
            {ACTION_GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="audit-actor" style={labelStyle}>Done by (e-mail)</label>
          <input id="audit-actor" value={draft.actor || ''} onChange={set('actor')} style={inputStyle} placeholder="name@…" />
        </div>
        <div>
          <label htmlFor="audit-target" style={labelStyle}>Record ID</label>
          <input id="audit-target" value={draft.targetId || ''} onChange={set('targetId')} style={inputStyle} placeholder="e.g. a payment ID" />
        </div>
        <div>
          <label htmlFor="audit-outcome" style={labelStyle}>Outcome</label>
          <select id="audit-outcome" value={draft.outcome || ''} onChange={set('outcome')} style={inputStyle}>
            <option value="">Any</option>
            <option value="success">Succeeded</option>
            <option value="failure">Failed</option>
          </select>
        </div>
        <div>
          <label htmlFor="audit-from" style={labelStyle}>From</label>
          <input id="audit-from" type="date" value={draft.from || ''} onChange={set('from')} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="audit-to" style={labelStyle}>To</label>
          <input id="audit-to" type="date" value={draft.to || ''} onChange={set('to')} style={inputStyle} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" style={btn('primary')}>Filter</button>
          <button type="button" onClick={() => { setDraft({}); setQuery({}); setPage(1); }} style={btn('outline')}>Clear</button>
        </div>
      </form>

      {error && <div role="alert" style={{ ...errorBox, margin: 16 }}>{error}</div>}
      {loading ? (
        <div style={{ padding: 40 }}><Loader /></div>
      ) : (
        !error && data && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', color: '#475569', textAlign: 'left', fontSize: 11.5 }}>
                  <th style={{ padding: '10px 14px' }}>WHEN</th>
                  <th style={{ padding: '10px 14px' }}>ACTION</th>
                  <th style={{ padding: '10px 14px' }}>DONE BY</th>
                  <th style={{ padding: '10px 14px' }}>RECORD</th>
                  <th style={{ padding: '10px 14px' }}>DETAILS</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>No entries match.</td></tr>
                ) : (
                  data.items.map((e) => {
                    const details = fmtDetails(e.details);
                    const open = expanded === e._id;
                    return (
                      <tr key={e._id} style={{ borderTop: '1px solid #F1F5F9', verticalAlign: 'top', background: e.outcome === 'failure' ? '#FFF7F7' : undefined }}>
                        <td style={{ padding: '8px 14px', whiteSpace: 'nowrap', color: '#334155' }}>{new Date(e.createdAt).toLocaleString()}</td>
                        <td style={{ padding: '8px 14px' }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>{e.action}</span>
                          {e.outcome === 'failure' && <div style={{ color: '#B91C1C', fontWeight: 700 }}>failed</div>}
                        </td>
                        <td style={{ padding: '8px 14px' }}>
                          {e.actor?.email || (e.actor?.kind === 'system' ? 'System' : '—')}
                          {e.actor?.kind && e.actor.kind !== 'system' && <div style={{ color: '#64748B' }}>{e.actor.role || e.actor.kind}</div>}
                        </td>
                        <td style={{ padding: '8px 14px' }}>
                          {e.target ? <>{e.target.type}<div style={{ fontFamily: 'monospace', color: '#64748B' }}>{e.target.id}</div></> : '—'}
                        </td>
                        <td style={{ padding: '8px 14px', color: '#334155', maxWidth: 420 }}>
                          <div style={open ? undefined : { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{details || '—'}</div>
                          {open && (e.ip || e.userAgent) && <div style={{ color: '#64748B', marginTop: 4 }}>{[e.ip, e.userAgent].filter(Boolean).join(' · ')}</div>}
                          {(details.length > 60 || e.ip || e.userAgent) && (
                            <button type="button" onClick={() => setExpanded(open ? null : e._id)} style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', cursor: 'pointer', fontSize: 12 }}>
                              {open ? 'Less' : 'More'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )
      )}
      {data && data.total > data.limit && (
        <div style={{ padding: '10px 20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <span style={{ marginRight: 'auto', color: '#64748B' }}>{data.total} entries</span>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={btn('outline', page <= 1)}>Newer</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} style={btn('outline', page >= pages)}>Older</button>
        </div>
      )}
    </div>
  );
};
