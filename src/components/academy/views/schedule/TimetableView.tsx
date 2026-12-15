import React, { useCallback, useEffect, useState } from 'react';
import { oversightService } from '../../../../services/oversight.service';
import type { SlotRef, TimetableResponse } from '../../../../services/oversight.service';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox } from '../courses/courseStyles';

/** Weekly timetable of every running programme, with teacher and student clashes. */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const slotText = (s: SlotRef) => `${s.title} (${s.day} ${s.startTime}–${s.endTime}${s.timezone !== 'Asia/Kolkata' ? `, ${s.timezone}` : ''})`;

export const TimetableView: React.FC = () => {
  const [data, setData] = useState<TimetableResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await oversightService.timetable());
    } catch (err: any) {
      setError(err.message || 'Could not load the timetable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div style={{ ...card, padding: 40 }}><Loader /></div>;
  if (error || !data) {
    return (
      <div role="alert" style={errorBox}>
        {error}{' '}
        <button type="button" onClick={load} style={{ marginLeft: 8, border: 'none', background: 'none', color: '#B91C1C', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}>Retry</button>
      </div>
    );
  }

  const clashes = data.teacherClashes.length + data.studentClashes.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ ...card, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Programme timetable</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            {data.programmes} running programme{data.programmes === 1 ? '' : 's'}, {data.slots.length} weekly slot{data.slots.length === 1 ? '' : 's'}. Times are shown in each programme's own timezone; clashes are checked at the same moment.
          </p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>

      <div style={{ ...card, padding: '14px 20px', borderColor: clashes ? '#FECACA' : '#BBF7D0', background: clashes ? '#FEF2F2' : '#F0FDF4' }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: clashes ? '#991B1B' : '#166534' }}>
          {clashes ? `${clashes} clash${clashes === 1 ? '' : 'es'} to resolve` : 'No clashes'}
        </div>
        {data.teacherClashes.map((c, i) => (
          <div key={`t${i}`} style={{ fontSize: 13, color: '#7F1D1D', marginTop: 6 }}>
            <i className="fas fa-chalkboard-teacher" /> <strong>{c.teacherName || 'A teacher'}</strong> teaches {slotText(c.a)} and {slotText(c.b)} at the same time.
          </div>
        ))}
        {data.studentClashes.map((c, i) => (
          <div key={`s${i}`} style={{ fontSize: 13, color: '#7F1D1D', marginTop: 6 }}>
            <i className="fas fa-user-graduate" /> {c.students} student{c.students === 1 ? ' is' : 's are'} in both {slotText(c.a)} and {slotText(c.b)}.
          </div>
        ))}
        {data.invalidSlots.length > 0 && (
          <div style={{ fontSize: 13, color: '#92400E', marginTop: 8 }}>
            <i className="fas fa-exclamation-triangle" /> {data.invalidSlots.length} slot{data.invalidSlots.length === 1 ? ' has' : 's have'} an invalid day or time and {data.invalidSlots.length === 1 ? 'is' : 'are'} not shown:{' '}
            {data.invalidSlots.map((s) => `${s.title} (${s.day} ${s.startTime}–${s.endTime})`).join('; ')}. Fix {data.invalidSlots.length === 1 ? 'it' : 'them'} in the programme settings.
          </div>
        )}
      </div>

      <div style={{ ...card, padding: 14, overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(150px, 1fr))', gap: 10 }}>
          {DAYS.map((day) => {
            const daySlots = data.slots.filter((s) => s.day === day);
            return (
              <div key={day}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#334155', padding: '4px 2px 8px', borderBottom: '2px solid #E2E8F0', marginBottom: 8 }}>
                  {day} <span style={{ color: '#94A3B8', fontWeight: 600 }}>({daySlots.length})</span>
                </div>
                {daySlots.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#CBD5E1' }}>—</div>
                ) : (
                  daySlots.map((s, i) => (
                    <div key={`${s.programId}-${i}`} style={{ border: '1px solid #E2E8F0', borderLeft: '3px solid #2563EB', borderRadius: 8, padding: '6px 8px', marginBottom: 8, background: '#FFFFFF' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#0F172A' }}>{s.startTime}–{s.endTime}</div>
                      <div style={{ fontSize: 12.5, color: '#0F172A', fontWeight: 600 }}>{s.title}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>
                        {s.code} · {s.studentCount} student{s.studentCount === 1 ? '' : 's'}
                        {s.timezone !== 'Asia/Kolkata' ? ` · ${s.timezone}` : ''}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#475569' }}>{s.teachers.map((t) => t.name).join(', ') || 'No teacher'}</div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
