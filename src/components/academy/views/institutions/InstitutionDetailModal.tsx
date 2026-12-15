import React, { useCallback, useEffect, useState } from 'react';
import { institutionsService } from '../../../../services/institutions.service';
import type { InstitutionDecision, InstitutionDetail } from '../../../../services/institutions.service';
import { Modal } from '../../../common/Modal';
import { Loader } from '../../../common/Loader';
import { useToast } from '../../../../hooks/useToast';
import { btn, errorBox, inputStyle, labelStyle } from '../courses/courseStyles';
import { InstitutionStatusBadge } from './institutionUi';

/**
 * One institution: profile, owner, member overview, programmes, and the status decisions
 * (approve, reject, suspend, reinstate). Suspension stops management actions only; members keep
 * the courses the organisation already gave them.
 */

const DECISION_TEXT: Record<InstitutionDecision, { label: string; variant: 'success' | 'danger' | 'primary'; help: string; reasonRequired: boolean }> = {
  approve: { label: 'Approve', variant: 'success', help: 'The organisation can invite members and set up departments and training programmes.', reasonRequired: false },
  reject: { label: 'Reject…', variant: 'danger', help: 'The organisation stays unable to invite or manage anyone. It can be approved later.', reasonRequired: true },
  suspend: { label: 'Suspend…', variant: 'danger', help: 'The organisation can no longer invite members or manage departments and programmes. Members keep the courses it already gave them.', reasonRequired: true },
  reinstate: { label: 'Reinstate…', variant: 'primary', help: 'The organisation can manage its members and programmes again.', reasonRequired: true },
};

interface InstitutionDetailModalProps {
  institutionId: string;
  onClose: () => void;
  onChanged: () => void;
  onOpenAccount: (userId: string) => void;
}

const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '5px 0', fontSize: 13, borderBottom: '1px solid #F1F5F9' };
const heading: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: '#475569', margin: '14px 0 4px' };

export const InstitutionDetailModal: React.FC<InstitutionDetailModalProps> = ({ institutionId, onClose, onChanged, onOpenAccount }) => {
  const [data, setData] = useState<InstitutionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<InstitutionDecision | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await institutionsService.get(institutionId));
    } catch (err: any) {
      setError(err.message || 'Could not load the institution.');
    }
  }, [institutionId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (decision: InstitutionDecision) => {
    if (!data) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await institutionsService.decide(data._id, decision, reason.trim(), data.status);
      showToast(`${res.message}${res.data.ownerNotified ? ' The owner was e-mailed.' : ' The owner could not be e-mailed.'}`, 'success');
      setPending(null);
      setReason('');
      onChanged();
      await load();
    } catch (err: any) {
      setActionError(err.message || 'Could not change the status.');
      if (err.status === 409) await load();
    } finally {
      setBusy(false);
    }
  };

  const choose = (decision: InstitutionDecision) => {
    setActionError(null);
    setReason('');
    if (DECISION_TEXT[decision].reasonRequired) setPending(decision);
    else submit(decision);
  };

  const needsReason = pending ? DECISION_TEXT[pending].reasonRequired : false;
  const footer = data && data.allowedDecisions.length > 0 && (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
      {pending ? (
        <>
          <button type="button" disabled={busy} onClick={() => setPending(null)} style={btn('outline', busy)}>Back</button>
          <button
            type="button"
            disabled={busy || (needsReason && reason.trim().length < 3)}
            onClick={() => submit(pending)}
            style={btn(DECISION_TEXT[pending].variant, busy || (needsReason && reason.trim().length < 3))}
          >
            {busy ? 'Saving…' : DECISION_TEXT[pending].label.replace('…', '')}
          </button>
        </>
      ) : (
        data.allowedDecisions.map((d) => (
          <button key={d} type="button" disabled={busy} onClick={() => choose(d)} style={btn(DECISION_TEXT[d].variant, busy)}>
            {busy && d === 'approve' ? 'Saving…' : DECISION_TEXT[d].label}
          </button>
        ))
      )}
    </div>
  );

  return (
    <Modal isOpen onClose={onClose} size="lg" title={data?.name || 'Institution'} subtitle={data ? data.institutionType.replace(/_/g, ' ') : undefined} footer={footer || undefined}>
      {error && <div role="alert" style={errorBox}>{error}</div>}
      {!data && !error && <div style={{ padding: 30 }}><Loader /></div>}
      {data && (
        <div>
          <div style={row}><span style={{ color: '#64748B' }}>Status</span><InstitutionStatusBadge status={data.status} /></div>
          {data.statusChangedAt && (
            <div style={row}>
              <span style={{ color: '#64748B' }}>Last decision</span>
              <span>{new Date(data.statusChangedAt).toLocaleString()}{data.statusChangedBy ? ` by ${data.statusChangedBy}` : ''}{data.statusReason ? `: ${data.statusReason}` : ''}</span>
            </div>
          )}
          <div style={row}>
            <span style={{ color: '#64748B' }}>Owner</span>
            {data.owner._id ? (
              <button type="button" onClick={() => onOpenAccount(data.owner._id)} style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', cursor: 'pointer', fontSize: 13 }}>
                {data.owner.name || data.owner.email}{data.owner.email && data.owner.name ? ` (${data.owner.email})` : ''}
              </button>
            ) : '—'}
          </div>
          <div style={row}><span style={{ color: '#64748B' }}>Contact</span><span>{[data.contactEmail, data.contactPhone].filter(Boolean).join(' · ') || '—'}</span></div>
          <div style={row}><span style={{ color: '#64748B' }}>Website</span><span>{data.website || '—'}</span></div>
          <div style={row}><span style={{ color: '#64748B' }}>Location</span><span>{[data.city, data.country].filter(Boolean).join(', ') || '—'}</span></div>
          <div style={row}><span style={{ color: '#64748B' }}>Registered</span><span>{new Date(data.createdAt).toLocaleDateString()}</span></div>
          {data.description && <p style={{ fontSize: 13, color: '#334155', margin: '10px 0 0' }}>{data.description}</p>}

          <div style={heading}>MEMBERS</div>
          <p style={{ fontSize: 12.5, color: '#334155', margin: '0 0 6px' }}>
            {data.activeMembers} active of {data.membership.total} · {data.membership.pendingInvites} invitation(s) pending · {data.departments} department(s)
          </p>
          {data.members.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>No members yet.</p>
          ) : (
            <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #F1F5F9', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <tbody>
                  {data.members.map((m) => (
                    <tr key={m._id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '6px 10px' }}>
                        <button type="button" onClick={() => onOpenAccount(m.userId)} style={{ border: 'none', background: 'none', padding: 0, color: '#0F172A', cursor: 'pointer', fontSize: 12.5, fontWeight: 600 }}>
                          {m.name || m.email || 'Unknown'}
                        </button>
                        <div style={{ color: '#64748B' }}>{m.email}</div>
                      </td>
                      <td style={{ padding: '6px 10px' }}>{m.role}</td>
                      <td style={{ padding: '6px 10px', color: m.status === 'active' ? '#166534' : '#92400E' }}>{m.status}</td>
                      <td style={{ padding: '6px 10px', color: '#64748B' }}>{m.joinedAt ? new Date(m.joinedAt).toLocaleDateString() : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data.membersTruncated && <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>Showing the first {data.members.length} members.</p>}

          <div style={heading}>TRAINING PROGRAMMES</div>
          {data.programmes.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>None.</p>
          ) : (
            data.programmes.map((p) => (
              <div key={p._id} style={row}><span>{p.title}</span><span style={{ color: '#64748B' }}>{p.status} · {p.courses} course(s)</span></div>
            ))
          )}

          {pending && (
            <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <p style={{ fontSize: 13, color: '#334155', margin: '0 0 8px' }}>{DECISION_TEXT[pending].help}</p>
              <label htmlFor="institution-reason" style={labelStyle}>Reason (required; the owner sees it and it is kept in the audit log)</label>
              <textarea id="institution-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
          )}
          {!pending && data.allowedDecisions.includes('approve') && (
            <p style={{ fontSize: 12.5, color: '#334155', margin: '12px 0 0' }}>{DECISION_TEXT.approve.help}</p>
          )}
          {actionError && <div role="alert" style={{ ...errorBox, marginTop: 10 }}>{actionError}</div>}
        </div>
      )}
    </Modal>
  );
};
