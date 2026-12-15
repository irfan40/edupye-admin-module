import React, { useCallback, useEffect, useState } from 'react';
import { coursesService } from '../../../../services/courses.service';
import type { AdminCourseList, CourseStatus } from '../../../../services/courses.service';
import { Loader } from '../../../common/Loader';
import { CourseDetailView } from './CourseDetailView';
import { CreateCourseModal } from './CreateCourseModal';
import { StatusBadge } from './courseUi';
import { formatInr, btn, card, errorBox } from './courseStyles';

/**
 * All courses on the marketplace, from every teacher (D-2). Opens a course for editing,
 * curriculum, enrolments, publishing and owner changes. URL: /academy/courses[/<courseId>].
 */

type StatusTab = CourseStatus | 'all';
const TABS: Array<{ id: StatusTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Draft' },
  { id: 'archived', label: 'Archived' },
];
const PAGE_SIZE = 25;
const ROOT = '/academy/courses';

const courseIdFromPath = () => {
  const m = window.location.pathname.match(/^\/academy\/courses\/([a-f0-9]{24})$/i);
  return m ? m[1] : null;
};

interface CoursesViewProps {
  onOpenAccount: (userId: string) => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({ onOpenAccount }) => {
  const [selectedId, setSelectedId] = useState<string | null>(courseIdFromPath);
  const [tab, setTab] = useState<StatusTab>('all');
  const [pricing, setPricing] = useState<'all' | 'paid' | 'free'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminCourseList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await coursesService.list({ status: tab, pricing, search, page, limit: PAGE_SIZE }));
    } catch (err: any) {
      setError(err.message || 'Could not load courses.');
    } finally {
      setLoading(false);
    }
  }, [tab, pricing, search, page]);

  useEffect(() => {
    if (!selectedId) load();
  }, [load, selectedId]);

  useEffect(() => {
    const onPop = () => setSelectedId(courseIdFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openCourse = (id: string | null) => {
    const target = id ? `${ROOT}/${id}` : ROOT;
    if (window.location.pathname !== target) window.history.pushState({}, '', target);
    setSelectedId(id);
  };

  if (selectedId) {
    return <CourseDetailView key={selectedId} courseId={selectedId} onBack={() => openCourse(null)} onOpenAccount={onOpenAccount} />;
  }

  const totalAll = data ? Object.values(data.counts).reduce((a, b) => a + (b || 0), 0) : undefined;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Courses</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            Every course on the marketplace. Changes are made on the owner's behalf and recorded in the audit log.
          </p>
        </div>
        <button type="button" onClick={() => setCreating(true)} style={btn('primary')}>
          <i className="fas fa-plus" /> New course
        </button>
      </div>

      <div style={{ padding: '12px 20px', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', borderBottom: '1px solid #E2E8F0' }}>
        <div role="tablist" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TABS.map((t) => {
            const count = t.id === 'all' ? totalAll : data?.counts?.[t.id];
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
                style={btn(active ? 'primary' : 'outline')}
              >
                {t.label}
                {typeof count === 'number' ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            aria-label="Price filter"
            value={pricing}
            onChange={(e) => {
              setPricing(e.target.value as typeof pricing);
              setPage(1);
            }}
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13 }}
          >
            <option value="all">Paid and free</option>
            <option value="paid">Paid only</option>
            <option value="free">Free only</option>
          </select>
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
              placeholder="Title, category or teacher"
              aria-label="Search courses"
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 13, width: 220 }}
            />
            <button type="submit" style={btn('outline')}>Search</button>
          </form>
        </div>
      </div>

      {error && (
        <div role="alert" style={{ ...errorBox, margin: 16 }}>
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
                  <th style={{ padding: '10px 14px' }}>COURSE</th>
                  <th style={{ padding: '10px 14px' }}>TEACHER</th>
                  <th style={{ padding: '10px 14px' }}>PRICE</th>
                  <th style={{ padding: '10px 14px' }}>STATUS</th>
                  <th style={{ padding: '10px 14px' }}>LEARNERS</th>
                  <th style={{ padding: '10px 14px' }}>UPDATED</th>
                </tr>
              </thead>
              <tbody>
                {data && data.courses.length > 0 ? (
                  data.courses.map((c) => (
                    <tr key={c.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <button
                          type="button"
                          onClick={() => openCourse(c.id)}
                          style={{ border: 'none', background: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', color: '#1D4ED8', fontWeight: 700, fontSize: 13 }}
                        >
                          {c.title}
                        </button>
                        <div style={{ fontSize: 12, color: '#64748B' }}>{c.category} · {c.level} · {c.totalLessons} lessons</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ color: '#0F172A', fontWeight: 600 }}>{c.provider.name || '—'}</div>
                        {c.price > 0 && c.provider.providerApprovalStatus !== 'approved' && (
                          <div style={{ fontSize: 11.5, color: '#B45309' }}>Provider not approved</div>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px' }}>{c.price > 0 ? formatInr(c.price) : 'Free'}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <StatusBadge status={c.status} />
                        {c.adminLock && <div style={{ fontSize: 11.5, color: '#991B1B', marginTop: 3 }}><i className="fas fa-lock" /> Locked by EduPye</div>}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#334155' }}>
                        {c.enrolments.total}
                        {c.enrolments.byPaymentStatus.pending ? <span style={{ color: '#B45309' }}> · {c.enrolments.byPaymentStatus.pending} awaiting payment</span> : null}
                        {c.pendingPayments ? <div style={{ fontSize: 11.5, color: '#B45309' }}>{c.pendingPayments} payment{c.pendingPayments === 1 ? '' : 's'} to verify</div> : null}
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#64748B' }}>{new Date(c.updatedAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>No courses match.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )
      )}

      {data && data.total > data.limit && (
        <div style={{ padding: '10px 20px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#475569' }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={btn('outline')}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={btn('outline')}>Next</button>
        </div>
      )}

      {creating && (
        <CreateCourseModal
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            openCourse(id);
          }}
        />
      )}
    </div>
  );
};
