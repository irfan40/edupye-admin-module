import React, { useCallback, useEffect, useState } from 'react';
import { paymentsService } from '../../../../services/payments.service';
import type { PaymentList, PaymentStatus } from '../../../../services/payments.service';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, formatInr, inputStyle } from '../courses/courseStyles';
import { PaymentStatusBadge } from './paymentUi';
import { PaymentReviewModal } from './PaymentReviewModal';

/**
 * Manual bank / UPI payments sent by learners for courses (course fees only).
 * The queue shows the oldest payment awaiting verification first.
 */

type Tab = PaymentStatus | 'stuck' | 'all';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'PENDING_VERIFICATION', label: 'Awaiting check' },
  { id: 'stuck', label: 'Access not granted' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

interface PaymentsQueueViewProps {
  onOpenAccount: (userId: string) => void;
}

export const PaymentsQueueView: React.FC<PaymentsQueueViewProps> = ({ onOpenAccount }) => {
  const [tab, setTab] = useState<Tab>('PENDING_VERIFICATION');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaymentList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(
        await paymentsService.list({
          status: tab === 'stuck' ? 'all' : tab,
          stuck: tab === 'stuck' || undefined,
          q: query,
          page,
          limit: 25,
        })
      );
    } catch (err: any) {
      setError(err.message || 'Could not load payments.');
    } finally {
      setLoading(false);
    }
  }, [tab, query, page]);

  useEffect(() => {
    load();
  }, [load]);

  const countFor = (t: Tab) => {
    if (!data) return undefined;
    if (t === 'stuck') return data.counts.approvedNotGranted;
    if (t === 'all') return undefined;
    return data.counts[t];
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Payments</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            Bank and UPI payments sent by learners. Check each one against the bank statement, then approve or reject it.
          </p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>

      <div role="tablist" style={{ padding: '10px 20px', display: 'flex', flexWrap: 'wrap', gap: 6, borderBottom: '1px solid #E2E8F0' }}>
        {TABS.map((t) => {
          const count = countFor(t.id);
          const alert = t.id === 'stuck' && (count || 0) > 0;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => { setTab(t.id); setPage(1); }}
              style={{ ...btn(tab === t.id ? 'primary' : alert ? 'danger' : 'outline') }}
            >
              {t.label}{typeof count === 'number' ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1); }}
        style={{ padding: '10px 20px', display: 'flex', gap: 8, flexWrap: 'wrap', borderBottom: '1px solid #E2E8F0' }}
      >
        <input
          aria-label="Search by learner, e-mail, UTR or reference"
          placeholder="Learner, e-mail, UTR or reference"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ ...inputStyle, maxWidth: 320 }}
        />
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
                  <th style={{ padding: '10px 14px' }}>SUBMITTED</th>
                  <th style={{ padding: '10px 14px' }}>LEARNER</th>
                  <th style={{ padding: '10px 14px' }}>FOR</th>
                  <th style={{ padding: '10px 14px' }}>AMOUNT</th>
                  <th style={{ padding: '10px 14px' }}>UTR</th>
                  <th style={{ padding: '10px 14px' }}>STATUS</th>
                  <th style={{ padding: '10px 14px' }} />
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
                    {tab === 'PENDING_VERIFICATION' && !query ? 'No payments are waiting to be checked.' : 'No payments match.'}
                  </td></tr>
                ) : (
                  data.items.map((p) => (
                    <tr key={p._id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>{new Date(p.submittedAt).toLocaleString()}</td>
                      <td style={{ padding: '10px 14px' }}>
                        {p.learner._id ? (
                          <button type="button" onClick={() => onOpenAccount(p.learner._id)} style={{ border: 'none', background: 'none', padding: 0, color: '#0F172A', fontWeight: 700, cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
                            {p.learner.name || p.learner.email}
                          </button>
                        ) : '—'}
                        <div style={{ fontSize: 12, color: '#64748B' }}>{p.learner.email}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {p.item.title}
                        <div style={{ fontSize: 12, color: '#64748B' }}>Course</div>
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 700 }}>{formatInr(p.amount)}</td>
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12 }}>{p.utr}</td>
                      <td style={{ padding: '10px 14px' }}><PaymentStatusBadge status={p.status} accessGranted={p.accessGranted} /></td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <button type="button" onClick={() => setOpenId(p._id)} style={btn(p.status === 'PENDING_VERIFICATION' ? 'primary' : 'outline')} aria-label={`Open payment ${p.utr}`}>
                          {p.status === 'PENDING_VERIFICATION' ? 'Review' : 'Open'}
                        </button>
                      </td>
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
      {openId && <PaymentReviewModal paymentId={openId} onClose={() => setOpenId(null)} onChanged={load} onOpenAccount={onOpenAccount} />}
    </div>
  );
};
