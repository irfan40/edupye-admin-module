import React, { useCallback, useEffect, useState } from 'react';
import { oversightService } from '../../../../services/oversight.service';
import type { LiveClassesResponse, LiveClassRow } from '../../../../services/oversight.service';
import { Modal } from '../../../common/Modal';
import { useToast } from '../../../../hooks/useToast';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox, inputStyle, labelStyle } from '../courses/courseStyles';

/**
 * Live classrooms: which are running now, how long, who attended, and rooms left open.
 * Rooms left open can be force-ended (owner decision: admin button, no background job).
 */

type Tab = 'all' | 'live' | 'scheduled' | 'ended';

interface LiveClassesViewProps {
  onOpenAccount: (userId: string) => void;
}

export const LiveClassesView: React.FC<LiveClassesViewProps> = ({ onOpenAccount }) => {
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LiveClassesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState<LiveClassRow | null>(null);
  const [endReason, setEndReason] = useState('');
  const [endBusy, setEndBusy] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await oversightService.liveClasses({ status: tab, page, limit: 50 }));
    } catch (err: any) {
      setError(err.message || 'Could not load live classes.');
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => {
    load();
  }, [load]);

  const stale = data?.liveClasses.filter((c) => c.stale).length || 0;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const allCount = data ? Object.values(data.counts).reduce((a, b) => a + (b || 0), 0) : undefined;

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Live classes</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            Live rooms from the last 7 days and the next 7, plus every room that is live now. Chat content is not shown here.
          </p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>
      <div role="tablist" style={{ padding: '10px 20px', display: 'flex', gap: 6, borderBottom: '1px solid #E2E8F0' }}>
        {(['all', 'live', 'scheduled', 'ended'] as Tab[]).map((t) => {
          const count = t === 'all' ? allCount : data?.counts[t];
          return (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setPage(1); }} style={btn(tab === t ? 'primary' : 'outline')}>
              {t === 'all' ? 'All' : t[0].toUpperCase() + t.slice(1)}{typeof count === 'number' ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      {stale > 0 && (
        <div role="status" style={{ margin: '12px 20px 0', padding: 10, borderRadius: 8, background: '#FEF2F2', color: '#991B1B', fontSize: 13 }}>
          <i className="fas fa-exclamation-triangle" /> {stale} room{stale === 1 ? ' is' : 's are'} still marked live long after {stale === 1 ? 'it' : 'they'} should have ended. Check with the host.
        </div>
      )}
      {error && <div role="alert" style={{ ...errorBox, margin: 16 }}>{error}</div>}

      {loading ? (
        <div style={{ padding: 40 }}><Loader /></div>
      ) : (
        !error && data && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', color: '#475569', textAlign: 'left', fontSize: 11.5 }}>
                  <th style={{ padding: '10px 14px' }}>CLASS</th>
                  <th style={{ padding: '10px 14px' }}>HOST</th>
                  <th style={{ padding: '10px 14px' }}>STATUS</th>
                  <th style={{ padding: '10px 14px' }}>STARTED</th>
                  <th style={{ padding: '10px 14px' }}>DURATION</th>
                  <th style={{ padding: '10px 14px' }}>STUDENTS</th>
                </tr>
              </thead>
              <tbody>
                {data.liveClasses.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>No live classes in this period.</td></tr>
                ) : (
                  data.liveClasses.map((c) => (
                    <tr key={c.id} style={{ borderTop: '1px solid #F1F5F9', background: c.stale ? '#FFF7F7' : undefined }}>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontWeight: 700, color: '#0F172A' }}>{c.title}</span>
                        <div style={{ fontSize: 12, color: '#64748B' }}>{c.sessionType.replace(/_/g, ' ')}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {c.host ? <button type="button" onClick={() => onOpenAccount(c.host!.id)} style={{ border: 'none', background: 'none', padding: 0, color: '#0F172A', cursor: 'pointer', fontSize: 13 }}>{c.host.name}</button> : '—'}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontWeight: 700, color: c.status === 'live' ? '#166534' : '#475569' }}>{c.status}</span>
                        {c.stale && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#B91C1C' }}>Left open</span>
                            <button
                              type="button"
                              onClick={() => { setEnding(c); setEndReason(''); setEndError(null); }}
                              style={{ ...btn('danger'), padding: '3px 8px', fontSize: 11.5 }}
                            >
                              Force end
                            </button>
                          </div>
                        )}
                        {c.autoEnded && <div style={{ fontSize: 12, color: '#64748B' }}>auto-ended</div>}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>{c.startedAt ? new Date(c.startedAt).toLocaleString() : '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>{c.totalDurationMinutes ? `${c.totalDurationMinutes} min` : c.status === 'live' ? 'running' : '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>
                        {c.attendees} of {c.invited} attended{c.status === 'live' ? ` · ${c.inRoomNow} in the room` : ''}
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
      {ending && (
        <Modal
          isOpen
          onClose={() => setEnding(null)}
          size="sm"
          title="End this room"
          subtitle={ending.title}
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setEnding(null)} style={btn('outline')}>Cancel</button>
              <button
                type="button"
                disabled={endReason.trim().length < 3 || endBusy}
                onClick={async () => {
                  setEndBusy(true);
                  setEndError(null);
                  try {
                    const res = await oversightService.forceEndLiveClass(ending.id, endReason.trim());
                    showToast(res.message, 'success');
                    setEnding(null);
                    await load();
                  } catch (err: any) {
                    setEndError(err.message || 'Could not end the room.');
                  } finally {
                    setEndBusy(false);
                  }
                }}
                style={btn('danger', endReason.trim().length < 3 || endBusy)}
              >
                {endBusy ? 'Ending…' : 'End room'}
              </button>
            </div>
          }
        >
          <p style={{ margin: '0 0 10px', fontSize: 13, color: '#334155' }}>
            The room closes and anyone still connected can no longer use it. If it belongs to a tuition session that ended more than 15 minutes ago,
            that session is completed exactly as the usual post-session rule would do; otherwise the session is not changed.
          </p>
          {endError && <div role="alert" style={{ ...errorBox, marginBottom: 10 }}>{endError}</div>}
          <label htmlFor="end-room-reason" style={labelStyle}>Reason (required, kept in the audit log)</label>
          <textarea id="end-room-reason" value={endReason} onChange={(e) => setEndReason(e.target.value)} maxLength={1000} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
        </Modal>
      )}
    </div>
  );
};
