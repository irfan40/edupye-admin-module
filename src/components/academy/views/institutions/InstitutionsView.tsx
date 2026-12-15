import React, { useCallback, useEffect, useState } from 'react';
import { institutionsService } from '../../../../services/institutions.service';
import type { InstitutionRow, InstitutionStatus } from '../../../../services/institutions.service';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, inputStyle } from '../courses/courseStyles';
import { InstitutionStatusBadge } from './institutionUi';
import { InstitutionDetailModal } from './InstitutionDetailModal';

/** EduPye institutions and organisations: approval queue, suspension and member overview. */

type Tab = InstitutionStatus | 'all';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'pending', label: 'Awaiting approval' },
  { id: 'active', label: 'Active' },
  { id: 'suspended', label: 'Suspended' },
  { id: 'inactive', label: 'Not approved' },
  { id: 'all', label: 'All' },
];

interface InstitutionsViewProps {
  onOpenAccount: (userId: string) => void;
}

export const InstitutionsView: React.FC<InstitutionsViewProps> = ({ onOpenAccount }) => {
  const [tab, setTab] = useState<Tab>('pending');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: InstitutionRow[]; total: number; limit: number; counts: Record<InstitutionStatus, number> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await institutionsService.list({ status: tab, q: query, page, limit: 25 }));
    } catch (err: any) {
      setError(err.message || 'Could not load institutions.');
    } finally {
      setLoading(false);
    }
  }, [tab, query, page]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Institutions</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            Schools, colleges, coaching centres and companies registered on EduPye. A new organisation cannot invite members until it is approved.
          </p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>
      <div role="tablist" style={{ padding: '10px 20px', display: 'flex', flexWrap: 'wrap', gap: 6, borderBottom: '1px solid #E2E8F0' }}>
        {TABS.map((t) => {
          const count = t.id === 'all' || !data ? undefined : data.counts[t.id];
          return (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setPage(1); }} style={btn(tab === t.id ? 'primary' : 'outline')}>
              {t.label}{typeof count === 'number' ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); setPage(1); }} style={{ padding: '10px 20px', display: 'flex', gap: 8, borderBottom: '1px solid #E2E8F0' }}>
        <input aria-label="Search institutions" placeholder="Name, e-mail or owner" value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...inputStyle, maxWidth: 320 }} />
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
                  <th style={{ padding: '10px 14px' }}>ORGANISATION</th>
                  <th style={{ padding: '10px 14px' }}>OWNER</th>
                  <th style={{ padding: '10px 14px' }}>MEMBERS</th>
                  <th style={{ padding: '10px 14px' }}>REGISTERED</th>
                  <th style={{ padding: '10px 14px' }}>STATUS</th>
                  <th style={{ padding: '10px 14px' }} />
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
                    {tab === 'pending' && !query ? 'No organisations are waiting for approval.' : 'No institutions match.'}
                  </td></tr>
                ) : (
                  data.items.map((i) => (
                    <tr key={i._id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontWeight: 700, color: '#0F172A' }}>{i.name}</span>
                        <div style={{ fontSize: 12, color: '#64748B' }}>{i.institutionType.replace(/_/g, ' ')}{i.city ? ` · ${i.city}` : ''}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {i.owner._id ? (
                          <button type="button" onClick={() => onOpenAccount(i.owner._id)} style={{ border: 'none', background: 'none', padding: 0, color: '#0F172A', cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
                            {i.owner.name || i.owner.email}
                          </button>
                        ) : '—'}
                        <div style={{ fontSize: 12, color: '#64748B' }}>{i.owner.email}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>{i.activeMembers}</td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>{new Date(i.createdAt).toLocaleDateString()}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <InstitutionStatusBadge status={i.status} />
                        {i.statusReason && i.status !== 'active' && <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>{i.statusReason}</div>}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <button type="button" onClick={() => setOpenId(i._id)} style={btn(i.status === 'pending' ? 'primary' : 'outline')} aria-label={`Open ${i.name}`}>
                          {i.status === 'pending' ? 'Review' : 'Open'}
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
      {openId && <InstitutionDetailModal institutionId={openId} onClose={() => setOpenId(null)} onChanged={load} onOpenAccount={onOpenAccount} />}
    </div>
  );
};
