import React, { useCallback, useEffect, useState } from 'react';
import { paymentsService } from '../../../../services/payments.service';
import type { PaymentDetail } from '../../../../services/payments.service';
import { Modal } from '../../../common/Modal';
import { Loader } from '../../../common/Loader';
import { useToast } from '../../../../hooks/useToast';
import { btn, errorBox, formatInr, inputStyle, labelStyle } from '../courses/courseStyles';
import { PaymentStatusBadge } from './paymentUi';

/**
 * One payment: the proof (screenshot, UTR, date), warnings, the learner's other payments,
 * and the approve / reject decision. Only a payment still awaiting verification can be decided.
 */

interface PaymentReviewModalProps {
  paymentId: string;
  onClose: () => void;
  onChanged: () => void;
  onOpenAccount: (userId: string) => void;
}

const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '5px 0', fontSize: 13, borderBottom: '1px solid #F1F5F9' };

export const PaymentReviewModal: React.FC<PaymentReviewModalProps> = ({ paymentId, onClose, onChanged, onOpenAccount }) => {
  const [data, setData] = useState<PaymentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await paymentsService.get(paymentId));
    } catch (err: any) {
      setError(err.message || 'Could not load the payment.');
    }
  }, [paymentId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    paymentsService
      .screenshotUrl(paymentId)
      .then((u) => {
        if (cancelled) URL.revokeObjectURL(u);
        else {
          url = u;
          setImageUrl(u);
        }
      })
      .catch((err) => !cancelled && setImageError(err.message || 'Could not load the screenshot.'));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [paymentId]);

  const decide = async (decision: 'approve' | 'reject') => {
    setBusy(true);
    setActionError(null);
    try {
      const res = await paymentsService.review(paymentId, decision, decision === 'reject' ? reason.trim() : '');
      const mailNote = res.data.learnerNotified ? ' The learner was e-mailed.' : ' The learner could not be e-mailed.';
      showToast(res.message + mailNote, res.data.status === 'APPROVED' && !res.data.accessGranted ? 'warning' : 'success');
      setRejecting(false);
      onChanged();
      await load();
    } catch (err: any) {
      setActionError(err.message || 'Could not save the decision.');
      if (err.status === 409) await load();
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const res = await paymentsService.retryGrant(paymentId);
      showToast(res.message, res.data.accessGranted ? 'success' : 'warning');
      onChanged();
      await load();
    } catch (err: any) {
      setActionError(err.message || 'Could not retry.');
    } finally {
      setBusy(false);
    }
  };

  const pending = data?.status === 'PENDING_VERIFICATION';
  const stuck = data?.status === 'APPROVED' && !data.accessGranted;

  const footer = data && (pending || stuck) && (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
      {pending && !rejecting && (
        <>
          <button type="button" disabled={busy} onClick={() => { setRejecting(true); setReason(''); setActionError(null); }} style={btn('danger', busy)}>Reject…</button>
          <button type="button" disabled={busy} onClick={() => decide('approve')} style={btn('success', busy)}>
            {busy ? 'Saving…' : `Approve ${formatInr(data.amount)}`}
          </button>
        </>
      )}
      {pending && rejecting && (
        <>
          <button type="button" disabled={busy} onClick={() => setRejecting(false)} style={btn('outline', busy)}>Back</button>
          <button type="button" disabled={busy || reason.trim().length < 3} onClick={() => decide('reject')} style={btn('danger', busy || reason.trim().length < 3)}>
            {busy ? 'Saving…' : 'Reject payment'}
          </button>
        </>
      )}
      {stuck && (
        <button type="button" disabled={busy} onClick={retry} style={btn('primary', busy)}>{busy ? 'Retrying…' : 'Retry granting access'}</button>
      )}
    </div>
  );

  return (
    <Modal isOpen onClose={onClose} size="lg" title="Payment" subtitle={data ? `${data.item.title} · ${data.learner.name || data.learner.email}` : undefined} footer={footer || undefined}>
      {error && <div role="alert" style={errorBox}>{error}</div>}
      {!data && !error && <div style={{ padding: 30 }}><Loader /></div>}
      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 18 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>SCREENSHOT</div>
            <div style={{ border: '1px solid #E2E8F0', borderRadius: 10, background: '#F8FAFC', minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {imageError ? (
                <div role="alert" style={{ ...errorBox, margin: 10 }}>{imageError}</div>
              ) : imageUrl ? (
                <a href={imageUrl} target="_blank" rel="noreferrer" title="Open full size">
                  <img src={imageUrl} alt="Payment screenshot uploaded by the learner" style={{ maxWidth: '100%', maxHeight: 460, display: 'block' }} />
                </a>
              ) : (
                <Loader />
              )}
            </div>
            <p style={{ fontSize: 11.5, color: '#64748B', margin: '6px 0 0' }}>Viewing the screenshot is recorded in the audit log.</p>
          </div>

          <div>
            {data.warnings.length > 0 && (
              <div role="status" style={{ padding: 10, borderRadius: 8, background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E', fontSize: 12.5, marginBottom: 12 }}>
                {data.warnings.map((w) => <div key={w}><i className="fas fa-exclamation-triangle" /> {w}</div>)}
              </div>
            )}
            <div style={row}><span style={{ color: '#64748B' }}>Status</span><PaymentStatusBadge status={data.status} accessGranted={data.accessGranted} /></div>
            <div style={row}><span style={{ color: '#64748B' }}>Amount</span><strong>{formatInr(data.amount)}</strong></div>
            <div style={row}><span style={{ color: '#64748B' }}>UTR / transaction ref.</span><span style={{ fontFamily: 'monospace' }}>{data.utr}</span></div>
            <div style={row}><span style={{ color: '#64748B' }}>Paid on (learner)</span><span>{new Date(data.paymentDate).toLocaleDateString()}</span></div>
            <div style={row}><span style={{ color: '#64748B' }}>Submitted</span><span>{new Date(data.submittedAt).toLocaleString()}</span></div>
            <div style={row}><span style={{ color: '#64748B' }}>Payment reference</span><span style={{ fontFamily: 'monospace' }}>{data.reference}</span></div>
            <div style={row}><span style={{ color: '#64748B' }}>For</span><span>Course: {data.item.title}</span></div>
            <div style={row}>
              <span style={{ color: '#64748B' }}>Learner</span>
              {data.learner._id ? (
                <button type="button" onClick={() => onOpenAccount(data.learner._id)} style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', cursor: 'pointer', fontSize: 13 }}>
                  {data.learner.name || data.learner.email}
                </button>
              ) : '—'}
            </div>
            {data.reviewedAt && (
              <div style={row}><span style={{ color: '#64748B' }}>Reviewed</span><span>{new Date(data.reviewedAt).toLocaleString()}{data.reviewedBy?.name ? ` by ${data.reviewedBy.name}` : ''}</span></div>
            )}
            {data.rejectionReason && <div style={row}><span style={{ color: '#64748B' }}>Reason given</span><span>{data.rejectionReason}</span></div>}
            {data.processingError && (
              <div role="alert" style={{ ...errorBox, marginTop: 10 }}>Access was not granted: {data.processingError}</div>
            )}

            {pending && (
              <p style={{ fontSize: 12.5, color: '#334155', margin: '12px 0 0' }}>
                Check the UTR and amount against the bank statement before approving. Approving gives the learner access straight away and e-mails them.
              </p>
            )}
            {pending && rejecting && (
              <div style={{ marginTop: 12 }}>
                <label htmlFor="payment-reject-reason" style={labelStyle}>Reason (the learner sees this, 3–1000 characters)</label>
                <textarea id="payment-reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
              </div>
            )}
            {actionError && <div role="alert" style={{ ...errorBox, marginTop: 10 }}>{actionError}</div>}

            {data.sameScreenshot.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>SAME SCREENSHOT USED IN</div>
                {data.sameScreenshot.map((s) => (
                  <div key={s._id} style={row}>
                    <span style={{ fontFamily: 'monospace' }}>{s.utr}</span>
                    <span>{s.sameLearner ? 'same learner' : 'another learner'} · <PaymentStatusBadge status={s.status} /></span>
                  </div>
                ))}
              </div>
            )}
            {data.history.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>THIS LEARNER'S OTHER PAYMENTS</div>
                {data.history.map((h) => (
                  <div key={h._id} style={row}>
                    <span>{h.item.title} · {formatInr(h.amount)}</span>
                    <PaymentStatusBadge status={h.status} accessGranted={h.accessGranted} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
