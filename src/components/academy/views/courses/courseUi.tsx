import React from 'react';

/** Status badge for the admin course screens. */

const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  published: { bg: '#DCFCE7', fg: '#166534' },
  draft: { bg: '#F1F5F9', fg: '#475569' },
  archived: { bg: '#FEE2E2', fg: '#991B1B' },
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const c = STATUS_COLORS[status] || STATUS_COLORS.draft;
  return <span style={{ padding: '3px 8px', borderRadius: 6, background: c.bg, color: c.fg, fontSize: 11.5, fontWeight: 700 }}>{status}</span>;
};
