import React from 'react';
import type { InstitutionStatus } from '../../../../services/institutions.service';

/** Status badge for EduPye institutions. "inactive" is what a rejected registration becomes. */

const LABELS: Record<InstitutionStatus, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Awaiting approval', bg: '#FEF3C7', fg: '#92400E' },
  active: { label: 'Active', bg: '#DCFCE7', fg: '#166534' },
  suspended: { label: 'Suspended', bg: '#FEE2E2', fg: '#991B1B' },
  inactive: { label: 'Not approved', bg: '#F1F5F9', fg: '#475569' },
};

export const InstitutionStatusBadge: React.FC<{ status: InstitutionStatus }> = ({ status }) => {
  const c = LABELS[status] || LABELS.inactive;
  return <span style={{ padding: '3px 8px', borderRadius: 6, background: c.bg, color: c.fg, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{c.label}</span>;
};
