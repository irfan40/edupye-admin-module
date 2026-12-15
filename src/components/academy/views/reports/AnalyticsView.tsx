import React, { useCallback, useEffect, useState } from 'react';
import { reportsService, type AdminAnalytics } from '../../../../services/reports.service';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, formatInr, inputStyle, labelStyle } from '../courses/courseStyles';

/**
 * Platform analytics (read-only): sign-ups, course enrolments, course revenue, top courses and
 * teacher activity by calendar month in India time. Money is shown to Admin and Super Admin only;
 * the server sends null to other roles, shown here as "—".
 */

const th: React.CSSProperties = { padding: '10px 14px', textAlign: 'left' };
const thNum: React.CSSProperties = { ...th, textAlign: 'right' };
const td: React.CSSProperties = { padding: '8px 14px', borderTop: '1px solid #F1F5F9' };
const tdNum: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' };
const money = (v: number | null | undefined) => (v === null || v === undefined ? '—' : formatInr(v));
const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const STATUS_LABELS: Record<string, string> = {
  PENDING_VERIFICATION: 'Waiting for verification',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

const Tile: React.FC<{ label: string; value: string; note?: string }> = ({ label, value, note }) => (
  <div style={{ ...card, padding: '16px 18px' }}>
    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{label}</div>
    <div style={{ fontSize: 26, fontWeight: 800, color: '#0F1E36', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    {note && <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>{note}</div>}
  </div>
);

export const AnalyticsView: React.FC = () => {
  const [months, setMonths] = useState(6);
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await reportsService.analytics(months));
    } catch (err: any) {
      setData(null);
      setError(err.message || 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    load();
  }, [load]);

  const showMoney = data ? data.totals.courseRevenue !== null : false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={card}>
        <div style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 320px' }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Analytics</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
              Sign-ups, course enrolments, revenue and teaching activity by month (India time).
            </p>
          </div>
          <div style={{ width: 180 }}>
            <label htmlFor="an-months" style={labelStyle}>Period</label>
            <select id="an-months" value={months} onChange={(e) => setMonths(Number(e.target.value))} style={inputStyle}>
              <option value={3}>Last 3 months</option>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
              <option value={24}>Last 24 months</option>
            </select>
          </div>
          <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
        </div>
      </div>

      {error && <div role="alert" style={errorBox}>{error}</div>}
      {loading && <div style={{ padding: 40 }}><Loader /></div>}

      {!loading && data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <Tile label="New accounts" value={data.totals.newAccounts.toLocaleString('en-IN')} note={`Since ${monthLabel(data.months[0].month)}`} />
            <Tile label="Course enrolments" value={data.totals.courseEnrolments.toLocaleString('en-IN')} note={`Since ${monthLabel(data.months[0].month)}`} />
            {showMoney && <Tile label="Course revenue" value={money(data.totals.courseRevenue)} note="Verified bank/UPI payments" />}
            {data.paymentStatus && (
              <Tile
                label="Payments to verify"
                value={(data.paymentStatus.PENDING_VERIFICATION || 0).toLocaleString('en-IN')}
                note="All time, right now"
              />
            )}
          </div>

          <div style={card}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>By month</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                    <th style={th}>MONTH</th>
                    <th style={thNum}>NEW ACCOUNTS</th>
                    <th style={thNum}>OF WHICH TEACHERS</th>
                    <th style={thNum}>COURSE ENROLMENTS</th>
                    {showMoney && <th style={thNum}>COURSE REVENUE</th>}
                    {showMoney && <th style={thNum}>PAYMENTS</th>}
                  </tr>
                </thead>
                <tbody>
                  {[...data.months].reverse().map((m) => (
                    <tr key={m.month}>
                      <td style={{ ...td, fontWeight: 700, color: '#0F172A' }}>{monthLabel(m.month)}</td>
                      <td style={tdNum}>{m.newAccounts}</td>
                      <td style={tdNum}>{m.newTeachers}</td>
                      <td style={tdNum}>{m.courseEnrolments}</td>
                      {showMoney && <td style={{ ...tdNum, fontWeight: 700 }}>{money(m.revenue?.course)}</td>}
                      {showMoney && <td style={tdNum}>{m.revenue?.courseCount ?? '—'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 16 }}>
            <div style={card}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>Top courses (all time)</div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                      <th style={th}>COURSE</th>
                      <th style={thNum}>ENROLMENTS</th>
                      <th style={thNum}>IN PERIOD</th>
                      <th style={thNum}>COMPLETED</th>
                      {showMoney && <th style={thNum}>REVENUE</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {data.topCourses.length === 0 ? (
                      <tr><td colSpan={5} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No enrolments yet.</td></tr>
                    ) : (
                      data.topCourses.map((c) => (
                        <tr key={c.courseId}>
                          <td style={{ ...td, fontWeight: 700, color: '#0F172A' }}>
                            {c.title}
                            {c.status && c.status !== 'published' && <span style={{ marginLeft: 6, color: '#64748B', fontWeight: 500 }}>({c.status})</span>}
                          </td>
                          <td style={tdNum}>{c.enrolments}</td>
                          <td style={tdNum}>{c.enrolmentsInPeriod}</td>
                          <td style={tdNum}>{c.completed} ({c.completionRate}%)</td>
                          {showMoney && <td style={tdNum}>{money(c.revenue)}</td>}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={card}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>Most active teachers (in period)</div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                      <th style={th}>TEACHER</th>
                      <th style={thNum}>LIVE CLASSES HELD</th>
                      <th style={thNum}>HOURS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.teacherActivity.length === 0 ? (
                      <tr><td colSpan={3} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No live classes held in this period.</td></tr>
                    ) : (
                      data.teacherActivity.map((t) => (
                        <tr key={t.teacherId}>
                          <td style={td}>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{t.name}</div>
                            {t.teacherCode && <div style={{ color: '#64748B', fontFamily: 'monospace' }}>{t.teacherCode}</div>}
                          </td>
                          <td style={tdNum}>{t.classesHeld}</td>
                          <td style={tdNum}>{t.hoursTaught}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {data.paymentStatus && Object.keys(data.paymentStatus).length > 0 && (
            <div style={{ ...card, padding: '14px 20px', fontSize: 12.5, color: '#334155' }}>
              <strong style={{ color: '#0F1E36' }}>Payment submissions (all time): </strong>
              {Object.entries(data.paymentStatus)
                .map(([k, v]) => `${STATUS_LABELS[k] || k}: ${v}`)
                .join(' · ')}
            </div>
          )}

          <p style={{ margin: 0, fontSize: 11.5, color: '#64748B' }}>{data.basis}</p>
        </>
      )}
    </div>
  );
};

export default AnalyticsView;
