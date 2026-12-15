import React, { useCallback, useEffect, useState } from 'react';
import { Modal } from '../../../common/Modal';
import { Loader } from '../../../common/Loader';
import { useToast } from '../../../../hooks/useToast';
import { coursesService, COURSE_LEVELS } from '../../../../services/courses.service';
import type {
  AdminCourseDetailResponse,
  AdminCourseEnrollment,
  CourseLevel,
  CourseOwnerOption,
  CourseStatus,
} from '../../../../services/courses.service';
import { OwnerPicker } from './OwnerPicker';
import { CurriculumEditor } from './CurriculumEditor';
import { StatusBadge } from './courseUi';
import { btn, card, errorBox, formatInr, inputStyle, labelStyle } from './courseStyles';
import { AssetUploadButton } from './AssetUploadButton';

/**
 * One course: details (editable), curriculum (editable), learners, publishing and owner changes.
 * The server applies the teacher's rules and records every change in the audit log.
 */

type Tab = 'details' | 'curriculum' | 'learners';

interface CourseDetailViewProps {
  courseId: string;
  onBack: () => void;
  onOpenAccount: (userId: string) => void;
}

export const CourseDetailView: React.FC<CourseDetailViewProps> = ({ courseId, onBack, onOpenAccount }) => {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminCourseDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('details');
  const [statusTarget, setStatusTarget] = useState<CourseStatus | null>(null);
  const [reassigning, setReassigning] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await coursesService.get(courseId));
    } catch (err: any) {
      setError(err.message || 'Could not load the course.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div style={{ ...card, padding: 40 }}><Loader /></div>;
  if (error || !data) {
    return (
      <div style={{ ...card, padding: 20 }}>
        <button type="button" onClick={onBack} style={btn('outline')}><i className="fas fa-arrow-left" /> All courses</button>
        <div role="alert" style={{ ...errorBox, marginTop: 16 }}>
          {error || 'Course not found.'}{' '}
          <button type="button" onClick={load} style={{ marginLeft: 8, border: 'none', background: 'none', color: '#B91C1C', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { course, enrolments, pendingPayments } = data;
  const ownerApproved = course.provider.providerApprovalStatus === 'approved';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ ...card, padding: 20 }}>
        <button type="button" onClick={onBack} style={{ ...btn('outline'), marginBottom: 14 }}><i className="fas fa-arrow-left" /> All courses</button>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0F1E36' }}>{course.title}</h2>
              <StatusBadge status={course.status} />
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#475569' }}>
              {course.price > 0 ? formatInr(course.price) : 'Free'} · {course.category} · {course.level} · {course.totalLessons} lessons
            </p>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569' }}>
              Owner:{' '}
              <button type="button" onClick={() => onOpenAccount(course.provider.id)} style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
                {course.provider.name}
              </button>{' '}
              <span style={{ color: ownerApproved ? '#166534' : '#B45309' }}>(provider: {course.provider.providerApprovalStatus})</span>
            </p>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748B' }}>
              {enrolments.total} learner{enrolments.total === 1 ? '' : 's'}
              {pendingPayments ? ` · ${pendingPayments} payment${pendingPayments === 1 ? '' : 's'} waiting for verification` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            {course.status !== 'published' && (
              <button type="button" onClick={() => setStatusTarget('published')} style={btn('success')}>
                <i className="fas fa-globe" /> {course.status === 'archived' ? 'Restore and publish' : 'Publish'}
              </button>
            )}
            {course.status === 'published' && (
              <button type="button" onClick={() => setStatusTarget('draft')} style={btn('outline')}>
                <i className="fas fa-eye-slash" /> Unpublish
              </button>
            )}
            {course.status === 'archived' && (
              <button type="button" onClick={() => setStatusTarget('draft')} style={btn('outline')}>
                <i className="fas fa-undo" /> Restore as draft
              </button>
            )}
            {course.status !== 'archived' && (
              <button type="button" onClick={() => setStatusTarget('archived')} style={btn('danger')}>
                <i className="fas fa-archive" /> Archive
              </button>
            )}
            <button type="button" onClick={() => setReassigning(true)} style={btn('outline')}>
              <i className="fas fa-exchange-alt" /> Change owner
            </button>
          </div>
        </div>
        {course.adminLock && (
          <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 13, color: '#991B1B' }}>
              <i className="fas fa-lock" /> <strong>Locked by EduPye</strong> since {new Date(course.adminLock.lockedAt).toLocaleDateString()}
              {course.adminLock.reason ? ` — ${course.adminLock.reason}` : ''}. The teacher can edit it but cannot publish it.
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Let the teacher publish this course again? The status stays as it is.')) return;
                try {
                  const res = await coursesService.liftLock(course.id);
                  showToast(res.message, 'success');
                  await load();
                } catch (err: any) {
                  showToast(err.message || 'Could not lift the lock.', 'error');
                }
              }}
              style={btn('outline')}
            >
              <i className="fas fa-lock-open" /> Let the teacher publish
            </button>
          </div>
        )}
      </div>

      <div style={card}>
        <div role="tablist" style={{ display: 'flex', gap: 6, padding: '10px 14px', borderBottom: '1px solid #E2E8F0' }}>
          {(
            [
              ['details', 'Details'],
              ['curriculum', `Curriculum (${course.sections.length} sections)`],
              ['learners', `Learners (${enrolments.total})`],
            ] as Array<[Tab, string]>
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} style={btn(tab === id ? 'primary' : 'outline')}>
              {label}
            </button>
          ))}
        </div>
        <div style={{ padding: 20 }}>
          {tab === 'details' && <DetailsForm data={data} onSaved={load} />}
          {tab === 'curriculum' && <CurriculumEditor courseId={course.id} sections={course.sections} onChanged={load} />}
          {tab === 'learners' && <LearnersTable courseId={course.id} onOpenAccount={onOpenAccount} />}
        </div>
      </div>

      {statusTarget && (
        <StatusModal
          current={course.status}
          target={statusTarget}
          learners={enrolments.total}
          onClose={() => setStatusTarget(null)}
          onConfirm={async (reason) => {
            const res = await coursesService.setStatus(course.id, statusTarget, reason, course.status);
            showToast(res.message, 'success');
            setStatusTarget(null);
            await load();
          }}
        />
      )}
      {reassigning && (
        <ReassignModal
          currentOwnerId={course.provider.id}
          paidAndLive={course.status === 'published' && course.price > 0}
          onClose={() => setReassigning(false)}
          onConfirm={async (owner, reason) => {
            const res = await coursesService.reassignOwner(course.id, owner.id, reason, course.provider.id);
            showToast(res.message, 'success');
            setReassigning(false);
            await load();
          }}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------

const DetailsForm: React.FC<{ data: AdminCourseDetailResponse; onSaved: () => Promise<void> }> = ({ data, onSaved }) => {
  const { showToast } = useToast();
  const c = data.course;
  const [form, setForm] = useState({
    title: c.title,
    shortDescription: c.shortDescription,
    description: c.description,
    category: c.category,
    level: c.level as CourseLevel,
    language: c.language,
    thumbnail: c.thumbnail,
    price: String(c.price),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priceNum = Number(form.price);
  const changed: Record<string, unknown> = {};
  if (form.title !== c.title) changed.title = form.title;
  if (form.shortDescription !== c.shortDescription) changed.shortDescription = form.shortDescription;
  if (form.description !== c.description) changed.description = form.description;
  if (form.category !== c.category) changed.category = form.category;
  if (form.level !== c.level) changed.level = form.level;
  if (form.language !== c.language) changed.language = form.language;
  if (form.thumbnail !== c.thumbnail) changed.thumbnail = form.thumbnail;
  if (priceNum !== c.price) changed.price = priceNum;
  const valid = form.title.trim().length > 0 && form.description.trim().length > 0 && Number.isFinite(priceNum) && priceNum >= 0;
  const dirty = Object.keys(changed).length > 0;

  const save = async () => {
    if (!dirty || !valid) return;
    if (changed.price !== undefined && c.status === 'published') {
      const ok = window.confirm(
        `Change the price of this live course from ${c.price > 0 ? formatInr(c.price) : 'free'} to ${priceNum > 0 ? formatInr(priceNum) : 'free'}? Learners who already paid or submitted a payment are not affected.`
      );
      if (!ok) return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await coursesService.update(c.id, changed);
      showToast(res.message, 'success');
      await onSaved();
    } catch (err: any) {
      setError(err.message || 'Could not save the course.');
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 820 }}>
      {error && <div role="alert" style={errorBox}>{error}</div>}
      <div>
        <label htmlFor="course-title" style={labelStyle}>Title</label>
        <input id="course-title" value={form.title} onChange={set('title')} maxLength={200} style={inputStyle} />
      </div>
      <div>
        <label htmlFor="course-short" style={labelStyle}>Short description</label>
        <input id="course-short" value={form.shortDescription} onChange={set('shortDescription')} maxLength={300} style={inputStyle} />
      </div>
      <div>
        <label htmlFor="course-description" style={labelStyle}>Description</label>
        <textarea id="course-description" value={form.description} onChange={set('description')} rows={6} style={{ ...inputStyle, resize: 'vertical' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
        <div>
          <label htmlFor="course-category" style={labelStyle}>Category</label>
          <input id="course-category" value={form.category} onChange={set('category')} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="course-level" style={labelStyle}>Level</label>
          <select id="course-level" value={form.level} onChange={set('level')} style={inputStyle}>
            {COURSE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="course-language" style={labelStyle}>Language</label>
          <input id="course-language" value={form.language} onChange={set('language')} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="course-price" style={labelStyle}>Price (₹, 0 = free)</label>
          <input id="course-price" type="number" min={0} step={1} value={form.price} onChange={set('price')} style={inputStyle} />
        </div>
      </div>
      <div>
        <label htmlFor="course-thumbnail" style={labelStyle}>Thumbnail image URL, or upload a PNG/JPEG/WEBP</label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <input id="course-thumbnail" value={form.thumbnail} onChange={set('thumbnail')} style={inputStyle} />
          <AssetUploadButton accept="image/png,image/jpeg,image/webp" label="Upload" onUploaded={(url) => setForm((f) => ({ ...f, thumbnail: url }))} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button type="button" onClick={save} disabled={!dirty || !valid || saving} style={btn('primary', !dirty || !valid || saving)}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {!valid && <span style={{ fontSize: 12.5, color: '#B91C1C' }}>A title, a description and a price of 0 or more are required.</span>}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------

const PAYMENT_FILTERS = [
  ['', 'All'],
  ['paid', 'Paid'],
  ['pending', 'Awaiting payment'],
  ['waived', 'Waived'],
  ['free', 'Free'],
] as const;

const LearnersTable: React.FC<{ courseId: string; onOpenAccount: (id: string) => void }> = ({ courseId, onOpenAccount }) => {
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AdminCourseEnrollment[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const limit = 25;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await coursesService.enrollments(courseId, { paymentStatus, page, limit });
      setRows(res.enrollments);
      setTotal(res.total);
    } catch (err: any) {
      setError(err.message || 'Could not load learners.');
    } finally {
      setLoading(false);
    }
  }, [courseId, paymentStatus, page]);

  useEffect(() => {
    load();
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {PAYMENT_FILTERS.map(([id, label]) => (
          <button
            key={id || 'all'}
            type="button"
            onClick={() => {
              setPaymentStatus(id);
              setPage(1);
            }}
            style={btn(paymentStatus === id ? 'primary' : 'outline')}
          >
            {label}
          </button>
        ))}
      </div>
      {error && <div role="alert" style={errorBox}>{error}</div>}
      {loading ? (
        <Loader />
      ) : (
        !error && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8FAFC', color: '#475569', textAlign: 'left', fontSize: 11.5 }}>
                <th style={{ padding: '8px 10px' }}>LEARNER</th>
                <th style={{ padding: '8px 10px' }}>PAYMENT</th>
                <th style={{ padding: '8px 10px' }}>PROGRESS</th>
                <th style={{ padding: '8px 10px' }}>ENROLLED</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: '#64748B' }}>No learners.</td></tr>
              ) : (
                rows.map((e) => (
                  <tr key={e.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '8px 10px' }}>
                      {e.learner ? (
                        <button type="button" onClick={() => onOpenAccount(e.learner!.id)} style={{ border: 'none', background: 'none', padding: 0, color: '#1D4ED8', fontWeight: 700, cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
                          {e.learner.name}
                        </button>
                      ) : (
                        'Deleted account'
                      )}
                      {e.learner && <div style={{ fontSize: 12, color: '#64748B' }}>{e.learner.email}</div>}
                    </td>
                    <td style={{ padding: '8px 10px' }}>{e.paymentStatus === 'pending' ? 'Awaiting payment' : e.paymentStatus}</td>
                    <td style={{ padding: '8px 10px' }}>{e.completedAt ? 'Completed' : `${e.progressPercentage}%`}</td>
                    <td style={{ padding: '8px 10px', color: '#64748B' }}>{new Date(e.enrolledAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )
      )}
      {total > limit && (
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={btn('outline', page <= 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} style={btn('outline', page >= pages)}>Next</button>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------

const StatusModal: React.FC<{
  current: CourseStatus;
  target: CourseStatus;
  learners: number;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}> = ({ current, target, learners, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsReason = current === 'published';
  const ok = !needsReason || (reason.trim().length >= 3 && reason.trim().length <= 1000);

  const title = target === 'published' ? 'Publish course' : target === 'archived' ? 'Archive course' : current === 'archived' ? 'Restore as draft' : 'Unpublish course';
  const explanation =
    target === 'published'
      ? 'The course becomes visible on the marketplace. It needs at least one lesson, and a paid course needs an approved course provider as owner.'
      : target === 'archived'
        ? `The course is hidden from the marketplace and cannot be bought. ${learners} enrolled learner${learners === 1 ? ' keeps' : 's keep'} access. The course is locked: the teacher cannot publish it again until an admin publishes it or lifts the lock.`
        : `The course goes back to draft and is hidden from the marketplace. ${learners} enrolled learner${learners === 1 ? ' keeps' : 's keep'} access. The course is locked: the teacher cannot publish it again until an admin publishes it or lifts the lock.`;

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={onClose} style={btn('outline')}>Cancel</button>
          <button
            type="button"
            disabled={!ok || busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await onConfirm(reason.trim());
              } catch (err: any) {
                setError(err.message || 'Could not change the status.');
              } finally {
                setBusy(false);
              }
            }}
            style={btn(target === 'archived' ? 'danger' : target === 'published' ? 'success' : 'primary', !ok || busy)}
          >
            {busy ? 'Working…' : title}
          </button>
        </div>
      }
    >
      <p style={{ margin: '0 0 10px', fontSize: 13, color: '#334155' }}>{explanation}</p>
      {error && <div role="alert" style={{ ...errorBox, marginBottom: 10 }}>{error}</div>}
      <label htmlFor="course-status-reason" style={labelStyle}>Reason {needsReason ? '(required, kept in the audit log)' : '(optional)'}</label>
      <textarea id="course-status-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
    </Modal>
  );
};

const ReassignModal: React.FC<{
  currentOwnerId: string;
  paidAndLive: boolean;
  onClose: () => void;
  onConfirm: (owner: CourseOwnerOption, reason: string) => Promise<void>;
}> = ({ currentOwnerId, paidAndLive, onClose, onConfirm }) => {
  const [owner, setOwner] = useState<CourseOwnerOption | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = Boolean(owner) && reason.trim().length >= 3 && reason.trim().length <= 1000;

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="md"
      title="Change course owner"
      subtitle="The new teacher manages the course and its curriculum from their own account."
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={onClose} style={btn('outline')}>Cancel</button>
          <button
            type="button"
            disabled={!ok || busy}
            onClick={async () => {
              if (!owner) return;
              setBusy(true);
              setError(null);
              try {
                await onConfirm(owner, reason.trim());
              } catch (err: any) {
                setError(err.message || 'Could not change the owner.');
              } finally {
                setBusy(false);
              }
            }}
            style={btn('primary', !ok || busy)}
          >
            {busy ? 'Working…' : 'Change owner'}
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {error && <div role="alert" style={errorBox}>{error}</div>}
        {paidAndLive && (
          <p style={{ margin: 0, fontSize: 12.5, color: '#B45309' }}>This is a live paid course: the new owner must be an approved course provider.</p>
        )}
        <div>
          <span style={labelStyle}>New owner</span>
          <OwnerPicker value={owner} onChange={setOwner} excludeId={currentOwnerId} />
        </div>
        <div>
          <label htmlFor="course-owner-reason" style={labelStyle}>Reason (required, kept in the audit log)</label>
          <textarea id="course-owner-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
      </div>
    </Modal>
  );
};
