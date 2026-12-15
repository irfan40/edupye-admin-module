import React, { useCallback, useEffect, useState } from 'react';
import {
  tuitionAdminService,
  type AdminTuitionProgram,
  type ProgrammeAttendanceReport,
} from '../../../services/tuitionAdmin.service';
import { Loader } from '../../common/Loader';
import { btn, card, errorBox, inputStyle, labelStyle } from './courses/courseStyles';

/**
 * Read-only attendance report for one programme. Teachers mark attendance in the EduPye app
 * (owner decision); when a teacher has not marked a class, attendance comes from who joined
 * the live class. Nothing can be changed here.
 */

interface AttendanceReportViewProps {
  programs: AdminTuitionProgram[];
}

const th: React.CSSProperties = { padding: '10px 14px', textAlign: 'left' };
const td: React.CSSProperties = { padding: '8px 14px', borderTop: '1px solid #F1F5F9' };
const fmtDate = (v: string | null) => (v ? new Date(v).toLocaleString() : '—');
const fmtPct = (v: number | null) => (v === null ? '—' : `${v}%`);

export const ProgrammePicker: React.FC<{
  id: string;
  programs: AdminTuitionProgram[];
  value: string;
  onChange: (id: string) => void;
}> = ({ id, programs, value, onChange }) => (
  <div style={{ minWidth: 260, flex: '0 1 360px' }}>
    <label htmlFor={id} style={labelStyle}>Programme</label>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
      <option value="">Choose a programme…</option>
      {programs.map((p) => (
        <option key={p._id || p.id} value={p._id || p.id}>
          {p.title} ({p.code}){p.status !== 'active' ? ` · ${p.status}` : ''}
        </option>
      ))}
    </select>
  </div>
);

export const AttendanceReportView: React.FC<AttendanceReportViewProps> = ({ programs }) => {
  const [programId, setProgramId] = useState('');
  const [report, setReport] = useState<ProgrammeAttendanceReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!programId) {
      setReport(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setReport(await tuitionAdminService.getAttendanceReport(programId));
    } catch (err: any) {
      setReport(null);
      setError(err.message || 'Could not load the attendance report.');
    } finally {
      setLoading(false);
    }
  }, [programId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={card}>
        <div style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 320px' }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Attendance report</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
              Read-only. Teachers mark attendance in the EduPye app; classes they did not mark use who joined the live class.
            </p>
          </div>
          <ProgrammePicker id="att-programme" programs={programs} value={programId} onChange={setProgramId} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={load} disabled={!programId} style={btn('outline', !programId)}>
              <i className="fas fa-sync-alt" /> Refresh
            </button>
            <button type="button" onClick={() => window.print()} disabled={!report} style={btn('outline', !report)}>
              <i className="fas fa-print" /> Print
            </button>
          </div>
        </div>
      </div>

      {error && <div role="alert" style={errorBox}>{error}</div>}
      {!programId && !error && (
        <div style={{ ...card, padding: 40, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
          Choose a programme to see its attendance.
        </div>
      )}
      {loading && <div style={{ padding: 40 }}><Loader /></div>}

      {!loading && report && (
        <>
          <div style={card}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>
              Students · {report.classesHeld} class{report.classesHeld === 1 ? '' : 'es'} held
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                    <th style={th}>STUDENT</th>
                    <th style={th}>CODE</th>
                    <th style={th}>ATTENDED</th>
                    <th style={th}>ATTENDANCE</th>
                  </tr>
                </thead>
                <tbody>
                  {report.students.length === 0 ? (
                    <tr><td colSpan={4} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No students are enrolled.</td></tr>
                  ) : (
                    report.students.map((s) => (
                      <tr key={s.id}>
                        <td style={td}>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{s.name || '—'}</div>
                          <div style={{ color: '#64748B' }}>{s.email}</div>
                        </td>
                        <td style={{ ...td, fontFamily: 'monospace' }}>{s.studentCode || '—'}</td>
                        <td style={td}>{s.classesAttended} of {s.classesHeld}</td>
                        <td style={{ ...td, fontWeight: 700, color: s.attendancePercent !== null && s.attendancePercent < 75 ? '#B91C1C' : '#0F172A' }}>
                          {fmtPct(s.attendancePercent)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>Classes held</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                    <th style={th}>CLASS</th>
                    <th style={th}>TEACHER</th>
                    <th style={th}>STARTED</th>
                    <th style={th}>MINUTES</th>
                    <th style={th}>PRESENT</th>
                    <th style={th}>MARKED BY</th>
                  </tr>
                </thead>
                <tbody>
                  {report.classes.length === 0 ? (
                    <tr><td colSpan={6} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No class has been held yet.</td></tr>
                  ) : (
                    report.classes.map((c) => (
                      <tr key={c.id}>
                        <td style={{ ...td, fontWeight: 700, color: '#0F172A' }}>{c.title}</td>
                        <td style={td}>{c.teacherName || '—'}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{fmtDate(c.startedAt)}</td>
                        <td style={td}>{c.durationMinutes ?? '—'}</td>
                        <td style={td}>{c.present} of {c.enrolled}</td>
                        <td style={td}>{c.source === 'teacher' ? 'Teacher' : 'Live-class join log'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AttendanceReportView;
