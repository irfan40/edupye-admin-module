import React, { useState } from 'react';
import { Modal } from '../../../common/Modal';
import { coursesService, COURSE_LEVELS } from '../../../../services/courses.service';
import type { CourseLevel, CourseOwnerOption } from '../../../../services/courses.service';
import { useToast } from '../../../../hooks/useToast';
import { OwnerPicker } from './OwnerPicker';
import { btn, inputStyle, labelStyle, errorBox } from './courseStyles';

/** Creates a course as a draft, owned by the chosen teacher. Curriculum is added afterwards. */

interface CreateCourseModalProps {
  onClose: () => void;
  onCreated: (courseId: string) => void;
}

export const CreateCourseModal: React.FC<CreateCourseModalProps> = ({ onClose, onCreated }) => {
  const { showToast } = useToast();
  const [owner, setOwner] = useState<CourseOwnerOption | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState<CourseLevel>('All Levels');
  const [price, setPrice] = useState('0');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priceNum = Number(price);
  const valid = Boolean(owner) && title.trim().length > 0 && description.trim().length > 0 && Number.isFinite(priceNum) && priceNum >= 0;

  const submit = async () => {
    if (!owner || !valid) return;
    setSaving(true);
    setError(null);
    try {
      const res = await coursesService.create({
        providerId: owner.id,
        title: title.trim(),
        description: description.trim(),
        category: category.trim() || undefined,
        level,
        price: priceNum,
      });
      showToast(res.message, 'success');
      onCreated(res.course.id);
    } catch (err: any) {
      setError(err.message || 'Could not create the course.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="md"
      title="New course"
      subtitle="Created as a draft for the teacher you choose. Add the curriculum, then publish."
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={onClose} style={btn('outline')}>Cancel</button>
          <button type="button" disabled={!valid || saving} onClick={submit} style={btn('primary', !valid || saving)}>
            {saving ? 'Creating…' : 'Create draft'}
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {error && <div role="alert" style={errorBox}>{error}</div>}
        <div>
          <span style={labelStyle}>Owner (teacher)</span>
          <OwnerPicker value={owner} onChange={setOwner} />
          {owner && Number(price) > 0 && owner.providerApprovalStatus !== 'approved' && (
            <p style={{ margin: '6px 0 0', fontSize: 12, color: '#B45309' }}>
              This teacher is not an approved course provider: the course can be created, but it can only be published while it is free or after they are approved.
            </p>
          )}
        </div>
        <div>
          <label htmlFor="new-course-title" style={labelStyle}>Title</label>
          <input id="new-course-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="new-course-description" style={labelStyle}>Description</label>
          <textarea id="new-course-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <div>
            <label htmlFor="new-course-category" style={labelStyle}>Category</label>
            <input id="new-course-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="General" style={inputStyle} />
          </div>
          <div>
            <label htmlFor="new-course-level" style={labelStyle}>Level</label>
            <select id="new-course-level" value={level} onChange={(e) => setLevel(e.target.value as CourseLevel)} style={inputStyle}>
              {COURSE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="new-course-price" style={labelStyle}>Price (₹, 0 = free)</label>
            <input id="new-course-price" type="number" min={0} step={1} value={price} onChange={(e) => setPrice(e.target.value)} style={inputStyle} />
          </div>
        </div>
      </div>
    </Modal>
  );
};
