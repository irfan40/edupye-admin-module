import React, { useRef, useState } from 'react';
import { coursesService } from '../../../../services/courses.service';
import { btn } from './courseStyles';

/**
 * Uploads one course file and hands back its stored path (e.g. /uploads/courses/<admin>/file.mp4).
 * The server checks the file type and its content; errors are shown, never hidden.
 */
export const AssetUploadButton: React.FC<{
  accept: string;
  label: string;
  onUploaded: (fileUrl: string, fileName: string) => void;
}> = ({ accept, label, onUploaded }) => {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const res = await coursesService.uploadAsset(file);
      onUploaded(res.data.fileUrl, res.data.fileName);
    } catch (err: any) {
      setError(err.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
      <input ref={input} type="file" accept={accept} onChange={pick} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
      <button type="button" onClick={() => input.current?.click()} disabled={busy} style={btn('outline', busy)}>
        <i className="fas fa-upload" /> {busy ? 'Uploading…' : label}
      </button>
      {error && <span role="alert" style={{ fontSize: 12, color: '#B91C1C' }}>{error}</span>}
    </span>
  );
};

export default AssetUploadButton;
