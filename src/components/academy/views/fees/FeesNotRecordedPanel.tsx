import React, { useCallback, useEffect, useState } from 'react';
import { Modal } from '../../../common/Modal';
import { useToast } from '../../../../hooks/useToast';
import { programmeFeesService, type FeeNotRecordedItem } from '../../../../services/programmeFees.service';
import type { AdminStudentItem } from '../../../../services/tuitionAdmin.service';
import { btn, card, errorBox, formatInr, inputStyle, labelStyle } from '../courses/courseStyles';

/**
 * D-4: students enrolled in a paid programme with no fee recorded for it. Enrolment is never blocked by fees;
 * this list is how they are followed up: collect the fee, or waive it with a reason (audited).
 */
export const FeesNotRecordedPanel: React.FC<{
  students: AdminStudentItem[];
  onCollect: (student: AdminStudentItem, amount: number) => void;
}> = ({ students, onCollect }) => {
  const { showToast } = useToast();
  const [items, setItems] = useState<FeeNotRecordedItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [waiving, setWaiving] = useState<FeeNotRecordedItem | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [waiveError, setWaiveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await programmeFeesService.list();
      setItems(res.items);
    } catch (err: any) {
      setItems(null);
      setError(err.message || 'Could not load students without a recorded fee.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submitWaiver = async () => {
    if (!waiving) return;
    setBusy(true);
    setWaiveError(null);
    try {
      const res = await programmeFeesService.waive(waiving.programId, waiving.studentId, reason.trim());
      showToast(res.message, 'success');
      setWaiving(null);
      await load();
    } catch (err: any) {
      setWaiveError(err.message || 'Could not waive the fee.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="fees-not-recorded-title" style={{ ...card, padding: 18, marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h3 id="fees-not-recorded-title" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0F172A' }}>
          Fee not recorded {items ? `(${items.length})` : ''}
        </h3>
        <span style={{ fontSize: 12, color: '#64748B' }}>Students in paid batches with no fee collected and no waiver.</span>
      </div>

      {error && (
        <div role="alert" style={{ ...errorBox, marginTop: 12 }}>
          {error}{' '}
          <button type="button" onClick={() => void load()} style={btn('outline')}>Retry</button>
        </div>
      )}
      {!error && items && items.length === 0 && (
        <p style={{ margin: '12px 0 0', fontSize: 13, color: '#15803D' }}>Every student in a paid batch has a fee recorded or waived.</p>
      )}
      {!error && items && items.length > 0 && (
        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '6px 8px' }}>Student</th>
                <th style={{ padding: '6px 8px' }}>Batch</th>
                <th style={{ padding: '6px 8px' }}>Fee</th>
                <th style={{ padding: '6px 8px' }} aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const student = students.find((s) => s.id === it.studentId);
                return (
                  <tr key={`${it.programId}:${it.studentId}`} style={{ borderTop: '1px solid #E2E8F0' }}>
                    <td style={{ padding: '8px' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>{it.studentName}</div>
                      <div style={{ color: '#64748B', fontSize: 12 }}>{it.studentCode || it.email}</div>
                    </td>
                    <td style={{ padding: '8px' }}>{it.programTitle} <span style={{ color: '#94A3B8' }}>{it.programCode}</span></td>
                    <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>{formatInr(it.fee.amount)} · {it.fee.billingType}</td>
                    <td style={{ padding: '8px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                      {student && (
                        <button type="button" onClick={() => onCollect(student, it.fee.amount)} style={{ ...btn('primary'), marginRight: 6 }}>
                          Collect fee
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Waive fee for ${it.studentName} in ${it.programTitle}`}
                        onClick={() => { setWaiving(it); setReason(''); setWaiveError(null); }}
                        style={btn('outline')}
                      >
                        Waive…
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {waiving && (
        <Modal
          isOpen
          onClose={() => !busy && setWaiving(null)}
          size="sm"
          title="Waive fee"
          subtitle={`${waiving.studentName} · ${waiving.programTitle}`}
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" disabled={busy} onClick={() => setWaiving(null)} style={btn('outline', busy)}>Cancel</button>
              <button type="button" disabled={busy || reason.trim().length < 3} onClick={() => void submitWaiver()} style={btn('danger', busy || reason.trim().length < 3)}>
                {busy ? 'Saving…' : 'Waive fee'}
              </button>
            </div>
          }
        >
          <p style={{ marginTop: 0, fontSize: 13, color: '#475569' }}>
            The student keeps studying in this batch without a fee ({formatInr(waiving.fee.amount)} · {waiving.fee.billingType}). Your reason is recorded in the audit log.
          </p>
          <label htmlFor="fee-waiver-reason" style={labelStyle}>Reason</label>
          <textarea
            id="fee-waiver-reason"
            value={reason}
            maxLength={1000}
            rows={3}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Merit scholarship approved by the director"
            style={{ ...inputStyle, resize: 'vertical' }}
          />
          {waiveError && <div role="alert" style={{ ...errorBox, marginTop: 10 }}>{waiveError}</div>}
        </Modal>
      )}
    </section>
  );
};
