import React, { useState } from 'react';
import {
  tuitionAdminService,
  type AdminTuitionProgram,
  type CreateTeacherResult,
} from '../../../services/tuitionAdmin.service';
import { useToast } from '../../../hooks/useToast';
import { btn, errorBox, inputStyle, labelStyle } from '../views/courses/courseStyles';

/**
 * Adds an approved teacher from the admin app. The teacher gets a permanent teacher ID and an e-mail
 * link to set their own password. Teachers can still register in EduPye and wait for approval.
 */

interface AddTeacherModalProps {
  programs: AdminTuitionProgram[];
  onClose: () => void;
  onSuccess: () => void;
}

export const AddTeacherModal: React.FC<AddTeacherModalProps> = ({ programs, onClose, onSuccess }) => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [programId, setProgramId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateTeacherResult | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError('Enter the teacher’s name and e-mail.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await tuitionAdminService.createTeacher({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        programId: programId || undefined,
      });
      setResult(res);
      showToast(res.message || 'Teacher added.', 'success');
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Could not add the teacher.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-teacher-title"
      style={{ position: 'fixed', inset: 0, background: 'rgba(15, 30, 54, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: 16 }}
    >
      <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 480, boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 id="add-teacher-title" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0F1E36' }}>Add a teacher</h3>
          <button type="button" aria-label="Close" onClick={onClose} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: '#64748B' }}>
            <i className="fas fa-times" />
          </button>
        </div>

        {result ? (
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: '#334155' }}>
            <div>
              <strong>{result.teacher.name}</strong> was added with teacher ID{' '}
              <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{result.teacher.teacherCode}</span>.
            </div>
            {result.setupLinkSent ? (
              <div>We e-mailed {result.teacher.email} a one-time link to set their password.</div>
            ) : (
              <div role="alert" style={{ ...errorBox, background: '#FFFBEB', borderColor: '#FDE68A', color: '#92400E' }}>
                The password link could not be sent. Give the teacher this temporary password privately; it is shown only once:{' '}
                <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{result.temporaryPassword}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={onClose} style={btn('primary')}>Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
              The teacher is approved straight away and gets an e-mail to set their password.
            </p>
            <div>
              <label htmlFor="at-name" style={labelStyle}>Full name</label>
              <input id="at-name" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} required maxLength={120} />
            </div>
            <div>
              <label htmlFor="at-email" style={labelStyle}>E-mail</label>
              <input id="at-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} required />
            </div>
            <div>
              <label htmlFor="at-phone" style={labelStyle}>Phone (optional)</label>
              <input id="at-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label htmlFor="at-prog" style={labelStyle}>Add to programme (optional)</label>
              <select id="at-prog" value={programId} onChange={(e) => setProgramId(e.target.value)} style={inputStyle}>
                <option value="">None for now</option>
                {programs
                  .filter((p) => p.status !== 'archived')
                  .map((p) => (
                    <option key={p._id || p.id} value={p._id || p.id}>{p.title} ({p.code})</option>
                  ))}
              </select>
            </div>
            {error && <div role="alert" style={errorBox}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={onClose} style={btn('outline')}>Cancel</button>
              <button type="submit" disabled={submitting} style={btn('primary', submitting)}>
                {submitting ? 'Adding…' : 'Add teacher'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddTeacherModal;
