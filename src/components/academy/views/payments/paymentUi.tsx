import React from 'react';
import type { PaymentStatus } from '../../../../services/payments.service';

/** Status badge for manual payments. An approved payment without access yet is shown as needing attention. */

const LABELS: Record<PaymentStatus, { label: string; bg: string; fg: string }> = {
  PENDING_VERIFICATION: { label: 'Awaiting check', bg: '#FEF3C7', fg: '#92400E' },
  APPROVED: { label: 'Approved', bg: '#DCFCE7', fg: '#166534' },
  REJECTED: { label: 'Rejected', bg: '#FEE2E2', fg: '#991B1B' },
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus; accessGranted?: boolean }> = ({ status, accessGranted }) => {
  const stuck = status === 'APPROVED' && accessGranted === false;
  const c = stuck ? { label: 'Approved · access not granted', bg: '#FEE2E2', fg: '#991B1B' } : LABELS[status] || LABELS.PENDING_VERIFICATION;
  return <span style={{ padding: '3px 8px', borderRadius: 6, background: c.bg, color: c.fg, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{c.label}</span>;
};
