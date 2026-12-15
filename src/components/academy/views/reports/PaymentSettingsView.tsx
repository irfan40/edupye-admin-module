import React, { useCallback, useEffect, useState } from 'react';
import { reportsService } from '../../../../services/reports.service';
import type { PaymentSettingsStatus } from '../../../../services/reports.service';
import { Loader } from '../../../common/Loader';
import { btn, card, errorBox } from '../courses/courseStyles';

/**
 * Read-only view of the bank / UPI details students see when paying (owner decision).
 * The details come from the server environment; they are changed there, not here.
 */

const SOURCE_TEXT: Record<PaymentSettingsStatus['source'], string> = {
  environment: 'Server environment (PAYMENT_* settings)',
  database: 'Database fallback (set with the set_payment_settings command)',
  none: 'Not configured',
};

export const PaymentSettingsView: React.FC = () => {
  const [data, setData] = useState<PaymentSettingsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await reportsService.paymentSettings());
    } catch (err: any) {
      setError(err.message || 'Could not load the payment settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasQr = Boolean(data?.live?.hasQrImage);
  useEffect(() => {
    if (!hasQr) return;
    let url: string | null = null;
    let cancelled = false;
    reportsService
      .paymentQrUrl()
      .then((u) => {
        if (cancelled) URL.revokeObjectURL(u);
        else {
          url = u;
          setQrUrl(u);
        }
      })
      .catch((err) => !cancelled && setQrError(err.message || 'Could not load the QR image.'));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [hasQr]);

  const row = (label: string, value: React.ReactNode) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', fontSize: 13, borderBottom: '1px solid #F1F5F9' }}>
      <span style={{ color: '#64748B' }}>{label}</span>
      <span style={{ textAlign: 'right', fontWeight: 600, color: '#0F172A' }}>{value || '—'}</span>
    </div>
  );

  return (
    <div style={card}>
      <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0F1E36' }}>Payment settings</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>What students see when they pay by bank transfer or UPI. This page is read-only.</p>
        </div>
        <button type="button" onClick={load} style={btn('outline')}><i className="fas fa-sync-alt" /> Refresh</button>
      </div>
      {error && <div role="alert" style={{ ...errorBox, margin: 16 }}>{error}</div>}
      {loading ? (
        <div style={{ padding: 40 }}><Loader /></div>
      ) : (
        data && (
          <div style={{ padding: 20 }}>
            <div
              role="status"
              style={{
                padding: 12,
                borderRadius: 10,
                marginBottom: 14,
                fontSize: 13.5,
                fontWeight: 700,
                background: data.studentsCanPay ? '#F0FDF4' : '#FEF2F2',
                border: `1px solid ${data.studentsCanPay ? '#BBF7D0' : '#FECACA'}`,
                color: data.studentsCanPay ? '#166534' : '#991B1B',
              }}
            >
              {data.studentsCanPay ? 'Students can pay. ' : 'Students cannot pay right now. '}
              <span style={{ fontWeight: 400 }}>Source: {SOURCE_TEXT[data.source]}</span>
            </div>
            {data.warnings.length > 0 && (
              <div style={{ padding: 10, borderRadius: 8, background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E', fontSize: 12.5, marginBottom: 14 }}>
                {data.warnings.map((w) => <div key={w}><i className="fas fa-exclamation-triangle" /> {w}</div>)}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 20 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>DETAILS SHOWN TO STUDENTS</div>
                {data.live ? (
                  <>
                    {row('Account holder', data.live.accountHolderName)}
                    {row('Bank', data.live.bankName)}
                    {row('Account number', <span style={{ fontFamily: 'monospace' }}>{data.live.accountNumberMasked}</span>)}
                    {row('IFSC', <span style={{ fontFamily: 'monospace' }}>{data.live.ifsc}</span>)}
                    {row('UPI ID', <span style={{ fontFamily: 'monospace' }}>{data.live.upiId}</span>)}
                    {row('Instructions', data.live.instructions)}
                    {row('Currency', data.live.currency)}
                  </>
                ) : (
                  <p style={{ fontSize: 13, color: '#64748B' }}>Nothing is shown: students see “payment details are not configured”.</p>
                )}
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', margin: '16px 0 4px' }}>CONFIGURATION</div>
                {row('Environment settings', data.environment.present ? (data.environment.valid ? 'set and valid' : `set, invalid: ${data.environment.problems.join(', ')}`) : 'not set')}
                {row('Database fallback', data.database.exists ? `${data.database.complete ? 'complete' : 'incomplete'}, ${data.database.isActive ? 'switched on' : 'switched off'}` : 'none')}
                <p style={{ fontSize: 12.5, color: '#475569', margin: '12px 0 0' }}>{data.howToChange}</p>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>UPI QR CODE</div>
                <div style={{ border: '1px solid #E2E8F0', borderRadius: 10, minHeight: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
                  {!hasQr ? (
                    <span style={{ fontSize: 13, color: '#64748B' }}>No QR image</span>
                  ) : qrError ? (
                    <div role="alert" style={{ ...errorBox, margin: 10 }}>{qrError}</div>
                  ) : qrUrl ? (
                    <img src={qrUrl} alt="UPI QR code students scan" style={{ maxWidth: '100%', maxHeight: 260 }} />
                  ) : (
                    <Loader />
                  )}
                </div>
                <p style={{ fontSize: 12, color: '#64748B', margin: '6px 0 0' }}>Scan it with a UPI app to check it opens the UPI ID above.</p>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
