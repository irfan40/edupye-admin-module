import React, { useEffect, useState } from 'react';
import { coursesService } from '../../../../services/courses.service';
import type { CourseOwnerOption } from '../../../../services/courses.service';
import { inputStyle } from './courseStyles';

/** Searches active teacher / course-provider accounts and lets the admin pick one. */

interface OwnerPickerProps {
  value: CourseOwnerOption | null;
  onChange: (owner: CourseOwnerOption | null) => void;
  excludeId?: string;
}

export const OwnerPicker: React.FC<OwnerPickerProps> = ({ value, onChange, excludeId }) => {
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<CourseOwnerOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      coursesService
        .owners(search.trim())
        .then((res) => {
          if (!cancelled) {
            setOptions(res.owners.filter((o) => o.id !== excludeId));
            setError(null);
          }
        })
        .catch((err: Error) => {
          if (!cancelled) setError(err.message || 'Could not load teachers.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, excludeId]);

  if (value) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderRadius: 8, border: '1px solid #93C5FD', background: '#EFF6FF' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A' }}>{value.name}</div>
          <div style={{ fontSize: 12, color: '#475569' }}>
            {value.email} · provider: {value.providerApprovalStatus}
          </div>
        </div>
        <button type="button" onClick={() => onChange(null)} style={{ border: 'none', background: 'none', color: '#1D4ED8', fontWeight: 700, cursor: 'pointer', fontSize: 12.5 }}>
          Change
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search teachers by name, email or code"
        aria-label="Search teachers"
        style={inputStyle}
      />
      {error && <p role="alert" style={{ margin: '6px 0 0', fontSize: 12.5, color: '#B91C1C' }}>{error}</p>}
      <div style={{ marginTop: 6, maxHeight: 180, overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: 8 }}>
        {loading && options.length === 0 ? (
          <p style={{ margin: 0, padding: 10, fontSize: 12.5, color: '#64748B' }}>Loading…</p>
        ) : options.length === 0 ? (
          <p style={{ margin: 0, padding: 10, fontSize: 12.5, color: '#64748B' }}>No matching teachers.</p>
        ) : (
          options.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o)}
              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', border: 'none', borderBottom: '1px solid #F1F5F9', background: '#FFFFFF', cursor: 'pointer' }}
            >
              <span style={{ fontWeight: 600, fontSize: 13, color: '#0F172A' }}>{o.name}</span>
              <span style={{ fontSize: 12, color: '#64748B' }}> · {o.email}{o.teacherCode ? ` · ${o.teacherCode}` : ''} · provider: {o.providerApprovalStatus}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
