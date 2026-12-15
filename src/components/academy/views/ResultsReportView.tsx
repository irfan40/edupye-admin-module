import React, { useCallback, useEffect, useState } from 'react';
import {
  tuitionAdminService,
  type AdminTuitionProgram,
  type ProgrammeResultsReport,
} from '../../../services/tuitionAdmin.service';
import { Loader } from '../../common/Loader';
import { btn, card, errorBox } from './courses/courseStyles';
import { ProgrammePicker } from './AttendanceReportView';

/**
 * Read-only results report for one programme: tests, assignments and homework that teachers set and
 * mark in the EduPye app (owner decision). Ungraded work is never averaged in as zero.
 */

interface ResultsReportViewProps {
  programs: AdminTuitionProgram[];
}

const th: React.CSSProperties = { padding: '10px 14px', textAlign: 'left' };
const td: React.CSSProperties = { padding: '8px 14px', borderTop: '1px solid #F1F5F9' };
const fmtPct = (v: number | null) => (v === null ? '—' : `${v}%`);
const fmtDate = (v: string | null) => (v ? new Date(v).toLocaleDateString() : '—');

export const ResultsReportView: React.FC<ResultsReportViewProps> = ({ programs }) => {
  const [programId, setProgramId] = useState('');
  const [report, setReport] = useState<ProgrammeResultsReport | null>(null);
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
      setReport(await tuitionAdminService.getResultsReport(programId));
    } catch (err: any) {
      setReport(null);
      setError(err.message || 'Could not load the results report.');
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
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Results report</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
              Read-only. Teachers set and mark tests, assignments and homework in the EduPye app.
            </p>
          </div>
          <ProgrammePicker id="res-programme" programs={programs} value={programId} onChange={setProgramId} />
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
          Choose a programme to see its results.
        </div>
      )}
      {loading && <div style={{ padding: 40 }}><Loader /></div>}

      {!loading && report && (
        <>
          <div style={card}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>Students</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                    <th style={th}>STUDENT</th>
                    <th style={th}>CODE</th>
                    <th style={th}>WORK SUBMITTED</th>
                    <th style={th}>SCORED TESTS</th>
                    <th style={th}>AVERAGE</th>
                    <th style={th}>HOMEWORK GRADED</th>
                  </tr>
                </thead>
                <tbody>
                  {report.students.length === 0 ? (
                    <tr><td colSpan={6} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No students are enrolled.</td></tr>
                  ) : (
                    report.students.map((s) => (
                      <tr key={s.id}>
                        <td style={td}>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{s.name || '—'}</div>
                          <div style={{ color: '#64748B' }}>{s.email}</div>
                        </td>
                        <td style={{ ...td, fontFamily: 'monospace' }}>{s.studentCode || '—'}</td>
                        <td style={td}>{s.workSubmitted}</td>
                        <td style={td}>{s.scoredTests}</td>
                        <td style={{ ...td, fontWeight: 700 }}>{fmtPct(s.averagePercent)}</td>
                        <td style={td}>{s.homeworkGraded}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>Tests and assignments</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                    <th style={th}>TITLE</th>
                    <th style={th}>TYPE</th>
                    <th style={th}>DUE</th>
                    <th style={th}>MARKS</th>
                    <th style={th}>SUBMISSIONS</th>
                    <th style={th}>AVERAGE</th>
                  </tr>
                </thead>
                <tbody>
                  {report.assessments.length === 0 ? (
                    <tr><td colSpan={6} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No tests or assignments yet.</td></tr>
                  ) : (
                    report.assessments.map((a) => (
                      <tr key={a.id}>
                        <td style={{ ...td, fontWeight: 700, color: '#0F172A' }}>{a.title}</td>
                        <td style={td}>{a.type === 'mcq_test' ? 'Test (MCQ)' : 'Assignment'}</td>
                        <td style={td}>{fmtDate(a.dueDate)}</td>
                        <td style={td}>{a.totalMarks ?? '—'}</td>
                        <td style={td}>{a.submissions}</td>
                        <td style={{ ...td, fontWeight: 700 }}>{fmtPct(a.averagePercent)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={card}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', fontWeight: 800, color: '#0F1E36' }}>Homework</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', color: '#475569', fontSize: 11.5 }}>
                    <th style={th}>TITLE</th>
                    <th style={th}>DUE</th>
                    <th style={th}>SUBMISSIONS</th>
                    <th style={th}>GRADED</th>
                  </tr>
                </thead>
                <tbody>
                  {report.homework.length === 0 ? (
                    <tr><td colSpan={4} style={{ ...td, padding: 32, textAlign: 'center', color: '#64748B' }}>No homework yet.</td></tr>
                  ) : (
                    report.homework.map((h) => (
                      <tr key={h.id}>
                        <td style={{ ...td, fontWeight: 700, color: '#0F172A' }}>{h.title}</td>
                        <td style={td}>{fmtDate(h.dueDate)}</td>
                        <td style={td}>{h.submissions}</td>
                        <td style={td}>{h.graded}</td>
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

export default ResultsReportView;
