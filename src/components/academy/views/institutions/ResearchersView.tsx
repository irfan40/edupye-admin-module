import React, { useCallback, useEffect, useState } from 'react';
import { institutionsService } from '../../../../services/institutions.service';
import type { ResearcherDetail, ResearcherRow } from '../../../../services/institutions.service';
import { userService } from '../../../../services/user.service';
import { useAuth } from '../../../../context/AuthContext';
import { useToast } from '../../../../hooks/useToast';
import { Modal } from '../../../common/Modal';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, inputStyle, labelStyle } from '../courses/courseStyles';

/**
 * Researchers on EduPye. There is no verification step (decision D-7): researchers use the workspace freely.
 * Their work is private, so only counts are shown. Locking an account uses the existing user status
 * control, which only a Super Admin may use on these accounts (D-3). There is deliberately no delete or
 * archive button here: for a Super Admin the existing delete endpoint removes the account permanently.
 */

const STATUS_COLORS: Record<string, string> = { Active: '#166534', Inactive: '#92400E', Locked: '#B91C1C', Archived: '#475569' };

const ResearcherModal: React.FC<{ id: string; onClose: () => void; onChanged: () => void }> = ({ id, onClose, onChanged }) => {
  const { isSuperAdmin } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<ResearcherDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<'Locked' | 'Active' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await institutionsService.researcher(id));
    } catch (err: any) {
      setError(err.message || 'Could not load the researcher.');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async () => {
    if (!data || !action) return;
    setBusy(true);
    setActionError(null);
    try {
      await userService.toggleStatus(data._id, action, reason.trim());
      showToast(action === 'Locked' ? 'Account locked.' : 'Account reactivated.', 'success');
      setAction(null);
      setReason('');
      onChanged();
      await load();
    } catch (err: any) {
      setActionError(err.message || 'The change was not saved.');
    } finally {
      setBusy(false);
    }
  };

  const status = data?.accountStatus || 'Active';
  const reasonOk = action === 'Active' || reason.trim().length >= 3;
  const footer = data && isSuperAdmin && (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
      {action ? (
        <>
          <button type="button" disabled={busy} onClick={() => setAction(null)} style={btn('outline', busy)}>Back</button>
          <button type="button" disabled={busy || !reasonOk} onClick={run} style={btn(action === 'Active' ? 'primary' : 'danger', busy || !reasonOk)}>
            {busy ? 'Saving…' : action === 'Locked' ? 'Lock account' : 'Reactivate account'}
          </button>
        </>
      ) : (
        <>
          {status === 'Active' && <button type="button" onClick={() => { setAction('Locked'); setReason(''); setActionError(null); }} style={btn('danger')}>Lock…</button>}
          {status !== 'Active' && <button type="button" onClick={() => { setAction('Active'); setReason(''); setActionError(null); }} style={btn('primary')}>Reactivate…</button>}
        </>
      )}
    </div>
  );

  const line = (label: string, value: React.ReactNode) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '5px 0', fontSize: 13, borderBottom: '1px solid #F1F5F9' }}>
      <span style={{ color: '#64748B' }}>{label}</span><span style={{ textAlign: 'right' }}>{value || '—'}</span>
    </div>
  );

  return (
    <Modal isOpen onClose={onClose} size="md" title={data?.name || 'Researcher'} subtitle={data?.email} footer={footer || undefined}>
      {error && <div role="alert" style={errorBox}>{error}</div>}
      {!data && !error && <div style={{ padding: 30 }}><Loader /></div>}
      {data && (
        <div>
          {line('Account', <span style={{ fontWeight: 700, color: STATUS_COLORS[status] || '#334155' }}>{status}</span>)}
          {line('Joined', new Date(data.joinedAt).toLocaleDateString())}
          {line('Last sign-in', data.lastLoginAt ? new Date(data.lastLoginAt).toLocaleString() : 'never')}
          {data.profile ? (
            <>
              {line('Institution', [data.profile.institution, data.profile.department].filter(Boolean).join(' · '))}
              {line('Academic status', data.profile.academicStatus)}
              {line('Highest qualification', data.profile.highestQualification)}
              {line('Location', [data.profile.state, data.profile.country].filter(Boolean).join(', '))}
              {line('Research domains', data.profile.domains.join(', '))}
              {line('Specialisations', data.profile.specializations.join(', '))}
              {line('Profile set-up', data.profile.onboardingCompleted ? 'complete' : 'not finished')}
            </>
          ) : (
            <p style={{ fontSize: 13, color: '#92400E', margin: '10px 0 0' }}>This researcher has not created a research profile yet.</p>
          )}
          <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', margin: '14px 0 4px' }}>ACTIVITY</div>
          <p style={{ fontSize: 13, color: '#334155', margin: 0 }}>
            {data.activity.ownProjects} project(s), collaborator on {data.activity.sharedProjects} · {data.activity.papers} paper(s) · {data.activity.notes} note(s) · {data.activity.documents} document(s)
          </p>
          <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>A researcher's work is private: only counts are shown.</p>

          {!isSuperAdmin && (
            <p style={{ fontSize: 12.5, color: '#64748B', margin: '12px 0 0' }}>Only a Super Admin can lock or reactivate researcher accounts.</p>
          )}
          {action && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <p style={{ fontSize: 13, color: '#334155', margin: '0 0 8px' }}>
                {action === 'Locked' && 'The researcher is signed out and cannot sign in until the account is reactivated. Their work is kept.'}
                {action === 'Active' && 'The researcher can sign in again.'}
              </p>
              {action !== 'Active' && (
                <>
                  <label htmlFor="researcher-reason" style={labelStyle}>Reason (required, kept in the audit log)</label>
                  <textarea id="researcher-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
                </>
              )}
            </div>
          )}
          {actionError && <div role="alert" style={{ ...errorBox, marginTop: 10 }}>{actionError}</div>}
        </div>
      )}
    </Modal>
  );
};

export const ResearchersView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: ResearcherRow[]; total: number; limit: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await institutionsService.researchers({ q: query, status, page, limit: 25 }));
    } catch (err: any) {
      setError(err.message || 'Could not load researchers.');
    } finally {
      setLoading(false);
    }
  }, [query, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Researchers</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            People using the research workspace. Researchers do not need approval; their work is private, so only counts are shown.
          </p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1); }} style={{ padding: '10px 20px', display: 'flex', gap: 8, flexWrap: 'wrap', borderBottom: '1px solid #E2E8F0' }}>
        <input aria-label="Search researchers" placeholder="Name, e-mail, institution or domain" value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...inputStyle, maxWidth: 320 }} />
        <select aria-label="Account status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} style={{ ...inputStyle, maxWidth: 160 }}>
          <option value="">Any status</option>
          <option value="Active">Active</option>
          <option value="Locked">Locked</option>
          <option value="Inactive">Inactive</option>
          <option value="Archived">Archived</option>
        </select>
        <button type="submit" style={btn('outline')}>Search</button>
        {query && <button type="button" onClick={() => { setSearch(''); setQuery(''); setPage(1); }} style={btn('outline')}>Clear</button>}
      </form>

      {error && <div role="alert" style={{ ...errorBox, margin: 16 }}>{error}</div>}
      {loading ? (
        <div style={{ padding: 40 }}><Loader /></div>
      ) : (
        !error && data && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', color: '#475569', textAlign: 'left', fontSize: 11.5 }}>
                  <th style={{ padding: '10px 14px' }}>RESEARCHER</th>
                  <th style={{ padding: '10px 14px' }}>INSTITUTION</th>
                  <th style={{ padding: '10px 14px' }}>DOMAINS</th>
                  <th style={{ padding: '10px 14px' }}>PROJECTS</th>
                  <th style={{ padding: '10px 14px' }}>JOINED</th>
                  <th style={{ padding: '10px 14px' }}>ACCOUNT</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>{query || status ? 'No researchers match.' : 'No researchers yet.'}</td></tr>
                ) : (
                  data.items.map((r) => (
                    <tr key={r._id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <button type="button" onClick={() => setOpenId(r._id)} style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', fontWeight: 700, cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
                          {r.name || r.email}
                        </button>
                        <div style={{ fontSize: 12, color: '#64748B' }}>{r.email}{!r.hasProfile ? ' · no profile yet' : ''}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>{r.institution || '—'}<div style={{ fontSize: 12, color: '#64748B' }}>{r.academicStatus}</div></td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>{r.domains.join(', ') || '—'}</td>
                      <td style={{ padding: '10px 14px' }}>{r.projects}</td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>{new Date(r.joinedAt).toLocaleDateString()}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: STATUS_COLORS[r.accountStatus] || '#334155' }}>{r.accountStatus}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )
      )}
      {data && data.total > data.limit && (
        <div style={{ padding: '10px 20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={btn('outline', page <= 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} style={btn('outline', page >= pages)}>Next</button>
        </div>
      )}
      {openId && <ResearcherModal id={openId} onClose={() => setOpenId(null)} onChanged={load} />}
    </div>
  );
};
