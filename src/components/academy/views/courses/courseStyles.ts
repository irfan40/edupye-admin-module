import type React from 'react';

/** Small shared styles and pieces for the admin course screens. */

export const card: React.CSSProperties = { backgroundColor: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', overflow: 'hidden' };

export const errorBox: React.CSSProperties = {
  padding: 12,
  borderRadius: 8,
  background: '#FEF2F2',
  border: '1px solid #FECACA',
  color: '#B91C1C',
  fontSize: 13,
};

export const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  fontSize: 13,
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

export const labelStyle: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 };

type Variant = 'primary' | 'outline' | 'danger' | 'success';

export const btn = (variant: Variant, disabled = false): React.CSSProperties => {
  const base: React.CSSProperties = {
    padding: '7px 13px',
    borderRadius: 8,
    fontSize: 12.5,
    fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.55 : 1,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    whiteSpace: 'nowrap',
  };
  switch (variant) {
    case 'primary':
      return { ...base, border: '1px solid #2563EB', background: '#2563EB', color: '#FFFFFF' };
    case 'success':
      return { ...base, border: '1px solid #16A34A', background: '#16A34A', color: '#FFFFFF' };
    case 'danger':
      return { ...base, border: '1px solid #FCA5A5', background: '#FFFFFF', color: '#B91C1C' };
    default:
      return { ...base, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155' };
  }
};

export const formatInr = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
