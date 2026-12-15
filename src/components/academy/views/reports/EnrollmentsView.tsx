import React, { useCallback, useEffect, useState } from 'react';
import { reportsService, type EnrolmentPage, type EnrolmentQuery } from '../../../../services/reports.service';
import type { AdminTuitionProgram } from '../../../../services/tuitionAdmin.service';
import { useAuth } from '../../../../context/AuthContext';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, inputStyle, labelStyle } from '../courses/courseStyles';

/**
 * All enrolments, read-only: course enrolments (Admin and Super Admin) and programme enrolments.
 */

interface EnrollmentsViewProps {
  programs: AdminTuitionProgram[];
  onOpenAccount?: (userId: string) => void;
}

const th: React.CSSProperties = { padding: '10px 14px', textAlign: 'left' };
const td: React.CSSProperties = { padding: '8px 14px', borderTop: '1px solid #F1F5F9' };
const LIMIT = 25;

export const EnrollmentsView: React.FC<EnrollmentsViewProps> = ({ programs, onOpenAccount }) => {
  const { isSuperAdmin, isAdmin } = useAuth();
  const canSeeCourses = isSuperAdmin || isAdmin;
  const [type, setType] = useState<EnrolmentQuery['type']>(canSeeCourses ? 'course' : 'programme');
  const [draftQ, setDraftQ] = useState('');
  const [q, setQ] = useState('');
  const [programId, setProgramId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<EnrolmentPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(
        await reportsService.enrollments({
          type,
          q: q || undefined,
          programId: type === 'programme' && programId ? programId : undefined,
          paymentStatus: type === 'course' && paymentStatus ? paymentStatus : undefined,
          page,
          limit: LIMIT,
        })
      );
    } catch (err: any) {
      setData(null);
      setError(err.message || 'Could not load enrolments.');
    } finally {
      setLoading(false);
    }
  }, [type, q, programId, paymentStatus, page]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const switchType = (t: EnrolmentQuery['type']) => {
    setType(t);
    setPage(1);
  };

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>All enrolments</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>Who is enrolled in which course or programme. Read-only.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 6 }}>
          {canSeeCourses && (
            <button type="button" role="tab" aria-selected={type === 'course'} onClick={() => switchType('course')} style={btn(type === 'course' ? 'primary' : 'outline')}>
              Courses
            </button>
          )}
          <button type="button" role="tab" aria-selected={type === 'programme'} onClick={() => switchType('programme')} style={btn(type === 'programme' ? 'primary' : 'outline')}>
            Programmes
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQ(draftQ.trim());
          setPage(1);
        }}
        style={{ padding: '12px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10, borderBottom: '1px solid #E2E8F0', alignItems: 'end' }}
      >
        <div>
          <label htmlFor="enr-q" style={labelStyle}>Student (name, e-mail or code)</label>
          <input id="enr-q" value={draftQ} onChange={(e) => setDraftQ(e.target.value)} style={inputStyle} placeholder="Search…" />
        </div>
        {type === 'programme' ? (
          <div>
            <label htmlFor="enr-prog" style={labelStyle}>Programme</label>
            <select id="enr-prog" value={programId} onChange={(e) => { setProgramId(e.target.value); setPage(1); }} style={inputStyle}>
              <option value="">All programmes</option>
              {programs.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>{p.title} ({p.code})</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label htmlFor="enr-pay" style={labelStyle}>Payment</label>
            <select id="enr-pay" value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} style={inputStyle}>
              <option value="">Any</option>
              <option value="paid">Paid</option>
              <option value="free">Free</option>
              <option value="waived">Waived</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" style={btn('primary')}>Search</button>
          <button type="button" onClick={() => { setDraftQ(''); setQ(''); setProgramId(''); setPaymentStatus(''); setPage(1); }} style={btn('outline')}>Clear</button>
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
                <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                  <th style={th}>STUDENT</th>
                  <th style={th}>{type === 'course' ? 'COURSE' : 'PROGRAMME'}</th>
                  {type === 'course' && <th style={th}>PAYMENT</th>}
                  {type === 'course' && <th style={th}>PROGRESS</th>}
                  {type === 'course' && <th style={th}>ENROLLED</th>}
                  {type === 'programme' && <th style={th}>PROGRAMME STATUS</th>}
                </tr>
              </thead>
              <tbody>
                {data.enrollments.length === 0 ? (
                  <tr><td colSpan={5} style={{ ...td, padding: 40, textAlign: 'center', color: '#64748B' }}>No enrolments match.</td></tr>
                ) : (
                  data.enrollments.map((e) => (
                    <tr key={e.id}>
                      <td style={td}>
                        {e.learner && onOpenAccount ? (
                          <button
                            type="button"
                            onClick={() => onOpenAccount(e.learner!.id)}
                            style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', fontWeight: 700, cursor: 'pointer', fontSize: 12.5 }}
                          >
                            {e.learner.name}
                          </button>
                        ) : (
                          <span style={{ fontWeight: 700 }}>{e.learner?.name || 'Deleted account'}</span>
                        )}
                        <div style={{ color: '#64748B' }}>
                          {[e.learner?.email, e.learner?.studentCode].filter(Boolean).join(' · ')}
                        </div>
                      </td>
                      <td style={td}>
                        {type === 'course'
                          ? e.course?.title || 'Deleted course'
                          : <>{e.programme?.title} <span style={{ color: '#64748B', fontFamily: 'monospace' }}>{e.programme?.code}</span></>}
                      </td>
                      {type === 'course' && <td style={{ ...td, textTransform: 'capitalize' }}>{e.paymentStatus}</td>}
                      {type === 'course' && <td style={td}>{e.progressPercentage ?? 0}%{e.status === 'completed' ? ' · completed' : ''}</td>}
                      {type === 'course' && <td style={{ ...td, whiteSpace: 'nowrap' }}>{e.enrolledAt ? new Date(e.enrolledAt).toLocaleDateString() : '—'}</td>}
                      {type === 'programme' && <td style={{ ...td, textTransform: 'capitalize' }}>{e.programme?.status}</td>}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )
      )}
      {data && data.total > 0 && (
        <div style={{ padding: '10px 20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <span style={{ marginRight: 'auto', color: '#64748B' }}>{data.total} enrolment{data.total === 1 ? '' : 's'}</span>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={btn('outline', page <= 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} style={btn('outline', page >= pages)}>Next</button>
        </div>
      )}
    </div>
  );
};

export default EnrollmentsView;
