import { useEffect, useState } from 'react';
import { openAcademyPath, reportsService } from '../../services/reports.service';
import type { DashboardOverview } from '../../services/reports.service';

/**
 * "Needs attention": live work-queue counts for the signed-in admin's role and modules, each linking
 * to the screen where it is handled. Admin and Super Admin also see verified payments (money).
 * Errors are shown as errors; no placeholder figures.
 */

const QUEUES: Array<{ key: keyof DashboardOverview['queues']; label: string; icon: string; path: string; urgent?: boolean }> = [
  { key: 'paymentsToVerify', label: 'Payments to verify', icon: 'fa-receipt', path: '/academy/payments' },
  { key: 'paymentsAccessNotGranted', label: 'Approved, access not granted', icon: 'fa-triangle-exclamation', path: '/academy/payments', urgent: true },
  { key: 'providersToReview', label: 'Course providers to review', icon: 'fa-chalkboard', path: '/academy/providers' },
  { key: 'institutionsToApprove', label: 'Institutions to approve', icon: 'fa-university', path: '/academy/institutions' },
  { key: 'feesNotRecorded', label: 'Students with no fee recorded', icon: 'fa-money-bill-wave', path: '/academy/fees/defaulters' },
  { key: 'liveRoomsLeftOpen', label: 'Live rooms left open', icon: 'fa-video', path: '/academy/schedule/live-classes', urgent: true },
];

const inr = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function DashboardWorkQueues() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    reportsService
      .overview()
      .then((d) => alive && setData(d))
      .catch((err) => alive && setError(err instanceof Error ? err.message : 'Could not load the work queues.'));
    return () => {
      alive = false;
    };
  }, []);

  const visible = data ? QUEUES.filter((q) => typeof data.queues[q.key] === 'number') : [];

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
          <i className="fas fa-list-check" style={{ color: '#0284c7' }} /> Needs attention
        </h3>
        <span style={{ fontSize: 12, color: '#64748b' }}>{!data && !error ? 'Loading…' : error ? 'Unavailable' : 'Live'}</span>
      </div>
      {error && (
        <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 12 }}>
          Work queues are unavailable: {error}
        </div>
      )}
      {data && visible.length === 0 && <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No work queues for your role.</p>}
      {data && visible.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {visible.map((q) => {
            const n = data.queues[q.key] || 0;
            const hot = n > 0 && q.urgent;
            return (
              <button
                key={q.key}
                type="button"
                onClick={() => openAcademyPath(q.path)}
                aria-label={`${q.label}: ${n}`}
                style={{
                  textAlign: 'left',
                  background: '#ffffff',
                  border: `1px solid ${hot ? '#fca5a5' : '#e2e8f0'}`,
                  borderRadius: 12,
                  padding: '12px 14px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ fontSize: 12, color: hot ? '#b91c1c' : '#475569', display: 'flex', gap: 6, alignItems: 'center' }}>
                  <i className={`fas ${q.icon}`} /> {q.label}
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: n > 0 ? (hot ? '#b91c1c' : '#0f172a') : '#94a3b8', marginTop: 4 }}>{n}</div>
              </button>
            );
          })}
        </div>
      )}

      {data?.revenue && (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="fas fa-indian-rupee-sign" style={{ color: '#16a34a' }} /> Verified payments
          </h3>
          <p style={{ margin: '0 0 10px', fontSize: 12, color: '#64748b' }}>{data.revenue.basis}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {([
              ['This month', data.revenue.thisMonth],
              ['Last 30 days', data.revenue.last30Days],
            ] as const).map(([label, w]) => (
              <div key={label} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, color: '#475569' }}>{label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{inr(w.total)}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {w.count} payment{w.count === 1 ? '' : 's'} (course fees)
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
