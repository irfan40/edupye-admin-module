import React, { useState } from 'react';
import { Modal } from '../../../common/Modal';
import { useToast } from '../../../../hooks/useToast';
import { coursesService } from '../../../../services/courses.service';
import type { AdminLesson, AdminSection, LessonContentType } from '../../../../services/courses.service';
import { btn, errorBox, inputStyle, labelStyle } from './courseStyles';
import { AssetUploadButton } from './AssetUploadButton';

/**
 * Sections and lessons of a course. Video and article lessons can be created here; document
 * and quiz lessons (which need the teacher's uploads) are listed and can be renamed or removed.
 */

interface CurriculumEditorProps {
  courseId: string;
  sections: AdminSection[];
  onChanged: () => Promise<void>;
}

type SectionDraft = { mode: 'add' } | { mode: 'edit'; section: AdminSection };
type LessonDraft = { mode: 'add'; sectionId: string } | { mode: 'edit'; sectionId: string; lesson: AdminLesson };

export const CurriculumEditor: React.FC<CurriculumEditorProps> = ({ courseId, sections, onChanged }) => {
  const { showToast } = useToast();
  const [sectionDraft, setSectionDraft] = useState<SectionDraft | null>(null);
  const [lessonDraft, setLessonDraft] = useState<LessonDraft | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const remove = async (key: string, label: string, run: () => Promise<{ message: string }>) => {
    if (!window.confirm(`Remove ${label}? Learners lose access to it.`)) return;
    setBusyKey(key);
    try {
      await run();
      showToast(`${label[0].toUpperCase()}${label.slice(1)} removed.`, 'success');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Could not remove it.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {sections.length === 0 && (
        <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>No curriculum yet. A course needs at least one lesson before it can be published.</p>
      )}
      {sections.map((s, i) => (
        <div key={s.id} style={{ border: '1px solid #E2E8F0', borderRadius: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 12px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', borderRadius: '10px 10px 0 0' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0F172A' }}>
                {i + 1}. {s.title}
              </div>
              {s.description && <div style={{ fontSize: 12, color: '#64748B' }}>{s.description}</div>}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" onClick={() => setLessonDraft({ mode: 'add', sectionId: s.id })} style={btn('outline')}>
                <i className="fas fa-plus" /> Lesson
              </button>
              <button type="button" onClick={() => setSectionDraft({ mode: 'edit', section: s })} style={btn('outline')}>Edit</button>
              <button
                type="button"
                disabled={busyKey === s.id}
                onClick={() => remove(s.id, `section "${s.title}" and its ${s.lessons.length} lesson${s.lessons.length === 1 ? '' : 's'}`, () => coursesService.deleteSection(courseId, s.id))}
                style={btn('danger', busyKey === s.id)}
              >
                Remove
              </button>
            </div>
          </div>
          {s.lessons.length === 0 ? (
            <p style={{ margin: 0, padding: '10px 12px', fontSize: 12.5, color: '#94A3B8' }}>No lessons in this section.</p>
          ) : (
            s.lessons.map((l) => (
              <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 12px', borderTop: '1px solid #F1F5F9' }}>
                <div style={{ fontSize: 13, color: '#0F172A' }}>
                  <i className={`fas ${l.contentType === 'video' ? 'fa-play-circle' : l.contentType === 'article' ? 'fa-file-alt' : l.contentType === 'quiz' ? 'fa-question-circle' : 'fa-file'}`} style={{ color: '#64748B', marginRight: 8 }} />
                  {l.title}
                  <span style={{ fontSize: 12, color: '#64748B' }}> · {l.contentType} · {l.durationMinutes} min{l.isPreviewFree ? ' · free preview' : ''}</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" onClick={() => setLessonDraft({ mode: 'edit', sectionId: s.id, lesson: l })} style={btn('outline')}>Edit</button>
                  <button
                    type="button"
                    disabled={busyKey === l.id}
                    onClick={() => remove(l.id, `lesson "${l.title}"`, () => coursesService.deleteLesson(courseId, s.id, l.id))}
                    style={btn('danger', busyKey === l.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ))}
      <div>
        <button type="button" onClick={() => setSectionDraft({ mode: 'add' })} style={btn('primary')}>
          <i className="fas fa-plus" /> Add section
        </button>
      </div>

      {sectionDraft && (
        <SectionModal
          draft={sectionDraft}
          onClose={() => setSectionDraft(null)}
          onSave={async (title, description) => {
            if (sectionDraft.mode === 'add') await coursesService.addSection(courseId, title, description);
            else await coursesService.updateSection(courseId, sectionDraft.section.id, title, description);
            showToast(sectionDraft.mode === 'add' ? 'Section added.' : 'Section updated.', 'success');
            setSectionDraft(null);
            await onChanged();
          }}
        />
      )}
      {lessonDraft && (
        <LessonModal
          draft={lessonDraft}
          onClose={() => setLessonDraft(null)}
          onSave={async (input) => {
            if (lessonDraft.mode === 'add') await coursesService.addLesson(courseId, lessonDraft.sectionId, input);
            else await coursesService.updateLesson(courseId, lessonDraft.sectionId, lessonDraft.lesson.id, input);
            showToast(lessonDraft.mode === 'add' ? 'Lesson added.' : 'Lesson updated.', 'success');
            setLessonDraft(null);
            await onChanged();
          }}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------

const SectionModal: React.FC<{
  draft: SectionDraft;
  onClose: () => void;
  onSave: (title: string, description: string) => Promise<void>;
}> = ({ draft, onClose, onSave }) => {
  const [title, setTitle] = useState(draft.mode === 'edit' ? draft.section.title : '');
  const [description, setDescription] = useState(draft.mode === 'edit' ? draft.section.description : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = title.trim().length > 0;
  return (
    <Modal
      isOpen
      onClose={onClose}
      size="sm"
      title={draft.mode === 'add' ? 'Add section' : 'Edit section'}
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
                await onSave(title.trim(), description.trim());
              } catch (err: any) {
                setError(err.message || 'Could not save the section.');
              } finally {
                setBusy(false);
              }
            }}
            style={btn('primary', !ok || busy)}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {error && <div role="alert" style={errorBox}>{error}</div>}
        <div>
          <label htmlFor="section-title" style={labelStyle}>Section title</label>
          <input id="section-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} style={inputStyle} />
        </div>
        <div>
          <label htmlFor="section-description" style={labelStyle}>Description (optional)</label>
          <textarea id="section-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
      </div>
    </Modal>
  );
};

const LessonModal: React.FC<{
  draft: LessonDraft;
  onClose: () => void;
  onSave: (input: { title: string; contentType?: LessonContentType; durationMinutes: number; videoUrl?: string; articleContent?: string; isPreviewFree: boolean }) => Promise<void>;
}> = ({ draft, onClose, onSave }) => {
  const existing = draft.mode === 'edit' ? draft.lesson : null;
  const editableType = !existing || existing.contentType === 'video' || existing.contentType === 'article';
  const [title, setTitle] = useState(existing?.title || '');
  const [contentType, setContentType] = useState<LessonContentType>(existing?.contentType || 'video');
  const [duration, setDuration] = useState(String(existing?.durationMinutes || 10));
  const [videoUrl, setVideoUrl] = useState(existing?.videoUrl || '');
  const [articleContent, setArticleContent] = useState(existing?.articleContent || '');
  const [isPreviewFree, setIsPreviewFree] = useState(Boolean(existing?.isPreviewFree));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const durationNum = Number(duration);
  const ok = title.trim().length > 0 && Number.isFinite(durationNum) && durationNum > 0;

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="md"
      title={draft.mode === 'add' ? 'Add lesson' : 'Edit lesson'}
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
                await onSave({
                  title: title.trim(),
                  contentType: editableType ? contentType : undefined,
                  durationMinutes: durationNum,
                  videoUrl: editableType && contentType === 'video' ? videoUrl.trim() : undefined,
                  articleContent: editableType && contentType === 'article' ? articleContent : undefined,
                  isPreviewFree,
                });
              } catch (err: any) {
                setError(err.message || 'Could not save the lesson.');
              } finally {
                setBusy(false);
              }
            }}
            style={btn('primary', !ok || busy)}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {error && <div role="alert" style={errorBox}>{error}</div>}
        <div>
          <label htmlFor="lesson-title" style={labelStyle}>Lesson title</label>
          <input id="lesson-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} style={inputStyle} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label htmlFor="lesson-type" style={labelStyle}>Type</label>
            {editableType ? (
              <select id="lesson-type" value={contentType} onChange={(e) => setContentType(e.target.value as LessonContentType)} style={inputStyle}>
                <option value="video">Video</option>
                <option value="article">Article</option>
              </select>
            ) : (
              <input id="lesson-type" value={`${existing?.contentType} (managed by the teacher)`} disabled style={inputStyle} />
            )}
          </div>
          <div>
            <label htmlFor="lesson-duration" style={labelStyle}>Duration (minutes)</label>
            <input id="lesson-duration" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} style={inputStyle} />
          </div>
        </div>
        {editableType && contentType === 'video' && (
          <div>
            <label htmlFor="lesson-video" style={labelStyle}>Video link (YouTube or another https link), or upload an MP4/WEBM file</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <input id="lesson-video" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" style={inputStyle} />
              <AssetUploadButton accept="video/mp4,video/webm" label="Upload" onUploaded={(url) => setVideoUrl(url)} />
            </div>
          </div>
        )}
        {editableType && contentType === 'article' && (
          <div>
            <label htmlFor="lesson-article" style={labelStyle}>Article text</label>
            <textarea id="lesson-article" value={articleContent} onChange={(e) => setArticleContent(e.target.value)} rows={8} style={{ ...inputStyle, resize: 'vertical' }} />
          </div>
        )}
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#334155' }}>
          <input type="checkbox" checked={isPreviewFree} onChange={(e) => setIsPreviewFree(e.target.checked)} />
          Free preview (visible before purchase)
        </label>
      </div>
    </Modal>
  );
};
