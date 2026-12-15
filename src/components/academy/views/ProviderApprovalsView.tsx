import React, { useCallback, useEffect, useState } from 'react';
import { accountsService } from '../../../services/accounts.service';
import type { ProviderItem, ProviderListResponse } from '../../../services/accounts.service';
import { Modal } from '../../common/Modal';
import { Loader } from '../../common/Loader';
import { useToast } from '../../../hooks/useToast';

/**
 * Course-provider approval queue. Only approved providers can publish paid courses
 * (the server enforces this when a course is published). Approving or rejecting is
 * recorded in the audit log; a reason is required to reject.
 */

type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';

const TABS: Array<{ id: StatusTab; label: string }> = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  pending: { bg: '#FEF3C7', fg: '#92400E' },
  approved: { bg: '#DCFCE7', fg: '#166534' },
  rejected: { bg: '#FEE2E2', fg: '#991B1B' },
  none: { bg: '#F1F5F9', fg: '#475569' },
};

const PAGE_SIZE = 25;

interface ProviderApprovalsViewProps {
  onOpenDetails: (userId: string) => void;
}

export const ProviderApprovalsView: React.FC<ProviderApprovalsViewProps> = ({ onOpenDetails }) => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<StatusTab>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProviderListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<ProviderItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await accountsService.listProviders({ status: tab, search, page, limit: PAGE_SIZE }));
    } catch (err: any) {
      setError(err.message || 'Could not load course providers.');
    } finally {
      setLoading(false);
    }
  }, [tab, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (provider: ProviderItem, decision: 'approved' | 'rejected', reason?: string) => {
    setBusyId(provider.id);
    try {
      const res = await accountsService.reviewProvider(provider.id, decision, reason, provider.providerApprovalStatus);
      showToast(res.message, 'success');
      setRejecting(null);
      setRejectReason('');
      await load();
    } catch (err: any) {
      showToast(err.message || 'Could not update the provider.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const approve = (p: ProviderItem) => {
    if (!window.confirm(`Approve ${p.name || p.email} as a course provider? They will be able to publish paid courses.`)) return;
    decide(p, 'approved');
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const reasonOk = rejectReason.trim().length >= 3 && rejectReason.trim().length <= 1000;

  return (
    <div style={{ backgroundColor: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Course providers</h2>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
          Teachers ask for review the first time they publish a paid course. Approving lets them publish paid courses;
          rejecting keeps paid publishing blocked. Courses already published are not changed.
        </p>
      </div>

      <div style={{ padding: '12px 20px', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', borderBottom: '1px solid #E2E8F0' }}>
        <div role="tablist" style={{ display: 'flex', gap: 6 }}>
          {TABS.map((t) => {
            const count = t.id === 'all' ? undefined : data?.counts?.[t.id];
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id);
                  setPage(1);
                }}
                style={{
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: active ? '1px solid #2563EB' : '1px solid #E2E8F0',
                  background: active ? '#2563EB' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.label}
                {typeof count === 'number' ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput.trim());
            setPage(1);
          }}
          style={{ display: 'flex', gap: 6 }}
        >
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or email"
            aria-label="Search providers"
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13, width: 220 }}
          />
          <button type="submit" style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            Search
          </button>
        </form>
      </div>

      {error && (
        <div role="alert" style={{ margin: 16, padding: 12, borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: 13 }}>
          {error}{' '}
          <button type="button" onClick={load} style={{ marginLeft: 8, border: 'none', background: 'none', color: '#B91C1C', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40 }}><Loader /></div>
      ) : (
        !error && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', color: '#475569', textAlign: 'left', fontSize: 11.5 }}>
                  <th style={{ padding: '10px 14px' }}>PROVIDER</th>
                  <th style={{ padding: '10px 14px' }}>COURSES</th>
                  <th style={{ padding: '10px 14px' }}>STATUS</th>
                  <th style={{ padding: '10px 14px' }}>REVIEW</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {data && data.providers.length > 0 ? (
                  data.providers.map((p) => {
                    const color = STATUS_COLORS[p.providerApprovalStatus] || STATUS_COLORS.none;
                    return (
                      <tr key={p.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{p.name || '—'}</div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>{p.email}</div>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#334155' }}>
                          {p.courses.total} total · {p.courses.paid} paid · {p.courses.published} published
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ padding: '3px 8px', borderRadius: 6, background: color.bg, color: color.fg, fontSize: 11.5, fontWeight: 700 }}>
                            {p.providerApprovalStatus}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', fontSize: 12, color: '#64748B', maxWidth: 260 }}>
                          {p.providerReviewedAt ? new Date(p.providerReviewedAt).toLocaleDateString() : 'Not reviewed'}
                          {p.providerReviewNote ? <div style={{ color: '#334155' }}>{p.providerReviewNote}</div> : null}
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => onOpenDetails(p.id)}
                            style={{ padding: '5px 9px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', marginRight: 6 }}
                          >
                            Details
                          </button>
                          {p.providerApprovalStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => approve(p)}
                              style={{ padding: '5px 9px', borderRadius: 6, border: 'none', background: '#16A34A', color: '#FFFFFF', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', marginRight: 6 }}
                            >
                              Approve
                            </button>
                          )}
                          {p.providerApprovalStatus !== 'rejected' && (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => {
                                setRejecting(p);
                                setRejectReason('');
                              }}
                              style={{ padding: '5px 9px', borderRadius: 6, border: '1px solid #FCA5A5', background: '#FFFFFF', color: '#B91C1C', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                            >
                              Reject
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
                      {tab === 'pending' ? 'No providers are waiting for review.' : 'No providers match.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )
      )}

      {data && data.total > data.limit && (
        <div style={{ padding: '10px 20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#475569' }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      <Modal
        isOpen={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        size="sm"
        title="Reject course provider"
        subtitle={rejecting ? rejecting.name || rejecting.email : undefined}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" onClick={() => setRejecting(null)} style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', cursor: 'pointer' }}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!reasonOk || busyId === rejecting?.id}
              onClick={() => rejecting && decide(rejecting, 'rejected', rejectReason.trim())}
              style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: reasonOk ? '#DC2626' : '#FCA5A5', color: '#FFFFFF', fontWeight: 700, cursor: reasonOk ? 'pointer' : 'not-allowed' }}
            >
              Reject provider
            </button>
          </div>
        }
      >
        <label htmlFor="provider-reject-reason" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
          Reason (required, stored with the decision)
        </label>
        <textarea
          id="provider-reject-reason"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          maxLength={1000}
          rows={4}
          style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }}
        />
        <p style={{ margin: '6px 0 0', fontSize: 12, color: '#64748B' }}>
          The provider can still publish free courses. Courses they already published stay published.
        </p>
      </Modal>
    </div>
  );
};
