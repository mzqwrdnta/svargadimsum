'use client';

import { useState, useRef, useEffect } from 'react';

interface ImageUploadProps {
  name: string;
  defaultValue?: string;
  folder?: string;
  label?: string;
  required?: boolean;
  onChange?: (url: string) => void;
}

export default function ImageUpload({
  name,
  defaultValue = '',
  folder = 'uploads',
  label = 'Image',
  required = false,
  onChange,
}: ImageUploadProps) {
  const [preview, setPreview] = useState(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [url, setUrl] = useState(defaultValue);
  const [useUrl, setUseUrl] = useState(false);
  const [prevDefault, setPrevDefault] = useState(defaultValue);
  const fileRef = useRef<HTMLInputElement>(null);

  if (prevDefault !== defaultValue) {
    setPrevDefault(defaultValue);
    setUrl(defaultValue);
    setPreview(defaultValue);
    setErrorMsg('');
  }

  const updateUrl = (nextUrl: string) => {
    setUrl(nextUrl);
    setPreview(nextUrl);
    onChange?.(nextUrl);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');

    if (!file.type.startsWith('image/')) {
      setErrorMsg('File harus berupa gambar (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran gambar maksimal 5MB.');
      return;
    }

    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        updateUrl(data.url);
        setUseUrl(false);
      } else {
        setErrorMsg('Upload gagal: ' + (data.error || 'Unknown error'));
      }
    } catch {
      setErrorMsg('Upload gagal. Periksa koneksi Anda.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="admin-label">{label} {required && '*'}</label>
      <input type="hidden" name={name} value={url} />

      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
        <button
          type="button"
          onClick={() => setUseUrl(false)}
          style={{
            padding: '6px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', border: 'none',
            background: !useUrl ? '#FF6B35' : '#f1f5f9', color: !useUrl ? 'white' : '#64748b',
          }}
        >
          Upload File
        </button>
        <button
          type="button"
          onClick={() => setUseUrl(true)}
          style={{
            padding: '6px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', border: 'none',
            background: useUrl ? '#FF6B35' : '#f1f5f9', color: useUrl ? 'white' : '#64748b',
          }}
        >
          Paste URL
        </button>
      </div>

      {!useUrl ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            style={{
              padding: '11px 18px', border: '2px dashed #d1d5db', borderRadius: '9px', background: '#fafafa',
              cursor: uploading ? 'wait' : 'pointer', fontSize: '13px', color: '#475569', fontWeight: '500',
              transition: 'all 0.15s', flex: 1, textAlign: 'center',
            }}
          >
            {uploading ? 'Mengunggah gambar...' : preview ? 'Ganti Gambar' : 'Klik untuk upload gambar (maks 5MB)'}
          </button>
        </div>
      ) : (
        <input
          type="text"
          value={url}
          onChange={(e) => updateUrl(e.target.value)}
          className="admin-input"
          placeholder="/img/photo.jpg atau https://..."
        />
      )}

      {errorMsg && <div className="admin-error-text">{errorMsg}</div>}

      {preview && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '10px' }}>
          <img
            src={preview}
            alt="Preview"
            style={{ height: '76px', width: '76px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #e2e8f0' }}
            onError={() => setPreview('')}
          />
          <button
            type="button"
            onClick={() => updateUrl('')}
            className="admin-btn admin-btn-ghost admin-btn-sm"
          >
            Hapus Gambar
          </button>
        </div>
      )}
    </div>
  );
}
