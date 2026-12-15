import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Loader } from '../common/Loader';
import { accountsService } from '../../services/accounts.service';
import type { AccountOverview } from '../../services/accounts.service';

/**
 * Read-only detail view for one student or teacher: profile, tuition programs and
 * requests, course enrolments, payment submissions, academy fees, verification and
 * courses taught. Payment screenshots and password data are never sent by the API.
 */

interface AccountOverviewModalProps {
  userId: string | null;
  onClose: () => void;
}

const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString() : '—');
const fmtMoney = (amount?: number, currency = 'INR') =>
  typeof amount === 'number' ? `${currency === 'INR' ? '₹' : `${currency} `}${amount.toLocaleString('en-IN')}` : '—';

const sectionTitle: React.CSSProperties = { margin: '18px 0 8px', fontSize: 13, fontWeight: 800, color: '#0F172A' };
const table: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', fontSize: 12.5 };
const th: React.CSSProperties = { textAlign: 'left', padding: '6px 8px', background: '#F8FAFC', color: '#475569', fontWeight: 700, borderBottom: '1px solid #E2E8F0' };
const td: React.CSSProperties = { padding: '6px 8px', borderBottom: '1px solid #F1F5F9', color: '#0F172A' };
const empty: React.CSSProperties = { fontSize: 12.5, color: '#94A3B8', margin: 0 };

const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div>
    <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>{label}</div>
    <div style={{ fontSize: 13, color: '#0F172A', fontWeight: 600, marginTop: 2, wordBreak: 'break-word' }}>{value ?? '—'}</div>
  </div>
);

export const AccountOverviewModal: React.FC<AccountOverviewModalProps> = ({ userId, onClose }) => {
  const [data, setData] = useState<AccountOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);
    accountsService
      .getAccountOverview(userId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'Could not load this account.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!userId) return null;

  const u = data?.user;
  const s = data?.student;
  const t = data?.teacher;
  const isTeacher = Boolean(u && (u.roles.includes('teacher') || u.roles.includes('provider') || u.teacherCode));

  return (
    <Modal isOpen onClose={onClose} size="lg" title={u ? u.name || u.email : 'Account details'} subtitle={u?.email}>
      {loading && <Loader />}
      {error && (
        <div role="alert" style={{ padding: 12, borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: 13 }}>
          {error}
        </div>
      )}
      {u && s && t && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <Field label="Status" value={u.archivedAt ? `Archived (${fmtDate(u.archivedAt)})` : u.status} />
            <Field label="Roles" value={u.roles.join(', ') || '—'} />
            <Field label="Phone" value={u.phone || '—'} />
            <Field label="Student code" value={u.studentCode || '—'} />
            <Field label="Teacher code" value={u.teacherCode || '—'} />
            <Field label="Tuition approval" value={u.tuitionApprovalStatus} />
            <Field label="Course provider" value={u.providerApprovalStatus} />
            <Field label="Joined" value={fmtDate(u.createdAt)} />
            <Field label="Last sign-in" value={fmtDate(u.lastLogin)} />
          </div>

          <h4 style={sectionTitle}>Tuition programs (as student)</h4>
          {s.programs.length === 0 ? (
            <p style={empty}>Not enrolled in any program.</p>
          ) : (
            <table style={table}>
              <thead><tr><th style={th}>Program</th><th style={th}>Code</th><th style={th}>Subject</th><th style={th}>Grade</th><th style={th}>Status</th></tr></thead>
              <tbody>
                {s.programs.map((p) => (
                  <tr key={p._id}><td style={td}>{p.title}</td><td style={td}>{p.code || '—'}</td><td style={td}>{p.subject || '—'}</td><td style={td}>{p.grade || '—'}</td><td style={td}>{p.status || '—'}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 style={sectionTitle}>Tuition requests and enrolments</h4>
          {s.tuitionRequests.length === 0 && s.tuitionEnrollments.length === 0 ? (
            <p style={empty}>No tuition requests.</p>
          ) : (
            <table style={table}>
              <thead><tr><th style={th}>Type</th><th style={th}>Subject</th><th style={th}>Class</th><th style={th}>Status</th><th style={th}>Hours</th><th style={th}>Date</th></tr></thead>
              <tbody>
                {s.tuitionRequests.map((r) => (
                  <tr key={r._id}><td style={td}>Request</td><td style={td}>{r.subject || '—'}</td><td style={td}>{r.classLevel || '—'}</td><td style={td}>{r.status}</td><td style={td}>—</td><td style={td}>{fmtDate(r.createdAt)}</td></tr>
                ))}
                {s.tuitionEnrollments.map((e) => (
                  <tr key={e._id}><td style={td}>Enrolment</td><td style={td}>{e.subject || '—'}</td><td style={td}>{e.classLevel || '—'}</td><td style={td}>{e.status}</td><td style={td}>{e.hoursRemaining ?? '—'} of {e.hoursPurchased ?? '—'} left</td><td style={td}>{fmtDate(e.enrolledAt)}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 style={sectionTitle}>Course enrolments</h4>
          {s.courseEnrollments.length === 0 ? (
            <p style={empty}>No course enrolments.</p>
          ) : (
            <table style={table}>
              <thead><tr><th style={th}>Course</th><th style={th}>Status</th><th style={th}>Payment</th><th style={th}>Progress</th><th style={th}>Enrolled</th></tr></thead>
              <tbody>
                {s.courseEnrollments.map((e) => (
                  <tr key={e.id}><td style={td}>{e.course?.title || 'Deleted course'}</td><td style={td}>{e.status}</td><td style={td}>{e.paymentStatus || '—'}</td><td style={td}>{e.progressPercentage}%</td><td style={td}>{fmtDate(e.enrolledAt)}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 style={sectionTitle}>Payment submissions</h4>
          {s.payments.length === 0 ? (
            <p style={empty}>No payments submitted.</p>
          ) : (
            <table style={table}>
              <thead><tr><th style={th}>For</th><th style={th}>Amount</th><th style={th}>UTR</th><th style={th}>Status</th><th style={th}>Submitted</th></tr></thead>
              <tbody>
                {s.payments.map((p) => (
                  <tr key={p.id}>
                    <td style={td}>{p.course?.title || 'Course'}</td>
                    <td style={td}>{fmtMoney(p.amount, p.currency)}</td>
                    <td style={td}>{p.utr}</td>
                    <td style={td}>{p.status}{p.rejectionReason ? ` — ${p.rejectionReason}` : ''}</td>
                    <td style={td}>{fmtDate(p.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 style={sectionTitle}>Academy fee payments</h4>
          {s.academyFeePayments.length === 0 ? (
            <p style={empty}>No academy fee payments.</p>
          ) : (
            <table style={table}>
              <thead><tr><th style={th}>Receipt</th><th style={th}>Period</th><th style={th}>Paid</th><th style={th}>Balance</th><th style={th}>Mode</th><th style={th}>Date</th></tr></thead>
              <tbody>
                {s.academyFeePayments.map((f) => (
                  <tr key={f._id}><td style={td}>{f.receiptNo || '—'}</td><td style={td}>{f.monthOrTerm || '—'}</td><td style={td}>{fmtMoney(f.amountPaid)}</td><td style={td}>{fmtMoney(f.balance)}</td><td style={td}>{f.paymentMode || '—'}</td><td style={td}>{fmtDate(f.paidAt)}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          {isTeacher && (
            <>
              <h4 style={sectionTitle}>Teaching</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginBottom: 8 }}>
                <Field label="Verification" value={t.verification?.status || 'No tuition profile'} />
                <Field label="Verification notes" value={t.verification?.notes || '—'} />
              </div>
              {t.programs.length === 0 ? (
                <p style={empty}>Not assigned to any program.</p>
              ) : (
                <table style={table}>
                  <thead><tr><th style={th}>Program</th><th style={th}>Code</th><th style={th}>Subject</th><th style={th}>Grade</th><th style={th}>Status</th></tr></thead>
                  <tbody>
                    {t.programs.map((p) => (
                      <tr key={p._id}><td style={td}>{p.title}</td><td style={td}>{p.code || '—'}</td><td style={td}>{p.subject || '—'}</td><td style={td}>{p.grade || '—'}</td><td style={td}>{p.status || '—'}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h4 style={sectionTitle}>Courses ({t.courses.length})</h4>
              {t.courses.length === 0 ? (
                <p style={empty}>No courses.</p>
              ) : (
                <table style={table}>
                  <thead><tr><th style={th}>Title</th><th style={th}>Status</th><th style={th}>Price</th><th style={th}>Created</th></tr></thead>
                  <tbody>
                    {t.courses.map((c) => (
                      <tr key={c.id}><td style={td}>{c.title}</td><td style={td}>{c.status}</td><td style={td}>{c.price > 0 ? fmtMoney(c.price, c.currency) : 'Free'}</td><td style={td}>{fmtDate(c.createdAt)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
};
