import React from 'react';
import type { AdminStudentItem, AdminTuitionProgram } from '../../../services/tuitionAdmin.service';

interface SessionReportViewProps {
  students: AdminStudentItem[];
  programs: AdminTuitionProgram[];
  academicSession: string;
}

/** Read-only session summary built from the live student and program lists. */
export const SessionReportView: React.FC<SessionReportViewProps> = ({ students, programs, academicSession }) => {
  const activePrograms = programs.filter((p) => p.status === 'active').length;
  const cards = [
    { label: 'ENROLLED STUDENTS', value: String(students.length), color: '#0F1E36' },
    { label: 'ACTIVE PROGRAMS', value: String(activePrograms), color: '#2563EB' },
    { label: 'CURRENT SESSION', value: academicSession, color: '#7C3AED' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '18px 22px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0F1E36' }}>Session Report</h2>
        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748B' }}>Summary of the current academic session.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        {cards.map((card) => (
          <div key={card.label} style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>{card.label}</span>
            <div style={{ fontSize: '28px', fontWeight: 800, color: card.color, marginTop: '4px' }}>{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SessionReportView;
