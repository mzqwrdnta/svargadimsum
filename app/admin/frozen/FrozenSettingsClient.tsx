'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { FrozenConfig } from '@/lib/frozen';

interface FrozenSettingsClientProps {
  initialConfig: FrozenConfig;
  saveFrozenConfig: (payload: FrozenConfig) => Promise<{ ok: boolean; error?: string; config?: FrozenConfig }>;
}

export default function FrozenSettingsClient({
  initialConfig,
  saveFrozenConfig,
}: FrozenSettingsClientProps) {
  const [form, setForm] = useState<FrozenConfig>(initialConfig);
  const [newFeature, setNewFeature] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3200);
  };

  const addFeature = () => {
    const trimmed = newFeature.trim();
    if (!trimmed) return;
    if (form.features.length >= 6) {
      showToast('error', 'Maksimal 6 poin keunggulan.');
      return;
    }
    setForm((prev) => ({ ...prev, features: [...prev.features, trimmed] }));
    setNewFeature('');
  };

  const removeFeature = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== idx),
    }));
  };

  const updateFeature = (idx: number, val: string) => {
    setForm((prev) => ({
      ...prev,
      features: prev.features.map((item, i) => (i === idx ? val : item)),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveFrozenConfig(form);
      if (res.ok) {
        if (res.config) setForm(res.config);
        showToast('success', 'Pengaturan halaman Frozen berhasil disimpan.');
      } else {
        showToast('error', res.error || 'Gagal menyimpan pengaturan.');
      }
    } catch {
      showToast('error', 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {toast && (
        <div
          className={`admin-alert ${toast.type === 'error' ? 'admin-alert-error' : 'admin-alert-success'}`}
          role="status"
          style={{ marginBottom: '16px' }}
        >
          {toast.text}
        </div>
      )}

      <div className="admin-grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleSubmit} className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">Pengaturan Halaman Frozen</div>
            <Link href="/frozen" target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-ghost admin-btn-sm">
              Buka `/frozen` ↗
            </Link>
          </div>
          <div className="admin-card-body">
            <div className="frozen-toggle-row">
              <label className="frozen-switch-item">
                <input
                  type="checkbox"
                  checked={form.showInNav}
                  onChange={(e) => setForm({ ...form, showInNav: e.target.checked })}
                />
                <div>
                  <strong>Tampilkan di Navbar &amp; Burger Menu</strong>
                  <span>Aktifkan agar link Frozen muncul di navigasi desktop dan mobile</span>
                </div>
              </label>

              <label className="frozen-switch-item">
                <input
                  type="checkbox"
                  checked={form.comingSoon}
                  onChange={(e) => {
                    const nextComingSoon = e.target.checked;
                    setForm({
                      ...form,
                      comingSoon: nextComingSoon,
                      badgeText: nextComingSoon && form.badgeText === 'Tersedia' ? 'Coming Soon' : !nextComingSoon && form.badgeText === 'Coming Soon' ? 'Tersedia' : form.badgeText,
                    });
                  }}
                />
                <div>
                  <strong>Status Coming Soon</strong>
                  <span>Jika aktif, halaman menampilkan banner Coming Soon &amp; tombol notif WhatsApp</span>
                </div>
              </label>
            </div>

            <div className="admin-grid-2" style={{ gap: '14px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Label di Menu Navigasi</label>
                <input
                  type="text"
                  className="admin-input"
                  value={form.navLabel}
                  onChange={(e) => setForm({ ...form, navLabel: e.target.value })}
                  maxLength={24}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Teks Badge Status</label>
                <input
                  type="text"
                  className="admin-input"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  maxLength={40}
                  required
                />
              </div>
            </div>

            <div className="admin-grid-2" style={{ gap: '14px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Judul Utama</label>
                <input
                  type="text"
                  className="admin-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  maxLength={90}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Estimasi Rilis / Info Tambahan</label>
                <input
                  type="text"
                  className="admin-input"
                  value={form.launchEstimate}
                  onChange={(e) => setForm({ ...form, launchEstimate: e.target.value })}
                  maxLength={50}
                  placeholder="Contoh: Segera Meluncur / Mei 2026"
                />
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Deskripsi Halaman</label>
              <textarea
                rows={3}
                className="admin-textarea"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                maxLength={320}
                required
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Template Pesan WhatsApp</label>
              <textarea
                rows={2}
                className="admin-textarea"
                value={form.whatsappText}
                onChange={(e) => setForm({ ...form, whatsappText: e.target.value })}
                maxLength={300}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Poin Keunggulan (maks. 6)</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                {form.features.map((feat, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="admin-input"
                      value={feat}
                      onChange={(e) => updateFeature(idx, e.target.value)}
                      maxLength={140}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      onClick={() => removeFeature(idx)}
                      aria-label="Hapus poin"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="admin-input"
                  value={newFeature}
                  onChange={(e) => setNewFeature(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addFeature();
                    }
                  }}
                  placeholder="Tambah poin keunggulan baru..."
                  maxLength={140}
                />
                <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={addFeature}>
                  + Tambah
                </button>
              </div>
            </div>

            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan Frozen'}
            </button>
          </div>
        </form>

        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">Live Preview Pengunjung</div>
            <span className={`admin-badge ${form.showInNav ? 'admin-badge-success' : 'admin-badge-neutral'}`}>
              {form.showInNav ? `Tampil di Nav (${form.navLabel})` : 'Tersembunyi di Nav'}
            </span>
          </div>
          <div className="admin-card-body">
            <div className="frozen-preview-box">
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <span className={`admin-badge ${form.comingSoon ? 'admin-badge-info' : 'admin-badge-success'}`}>
                  {form.badgeText || 'Coming Soon'}
                </span>
                {form.launchEstimate && (
                  <span className="admin-badge admin-badge-warning">{form.launchEstimate}</span>
                )}
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                {form.title || 'Svarga Dimsum Frozen'}
              </h3>
              <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.6, marginBottom: '16px' }}>
                {form.subtitle}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <span className="admin-btn admin-btn-sm" style={{ background: '#25d366', color: '#fff', pointerEvents: 'none' }}>
                  {form.comingSoon ? 'Kabari Saya via WhatsApp' : 'Pesan Dimsum Frozen'}
                </span>
                <span className="admin-btn admin-btn-secondary admin-btn-sm" style={{ pointerEvents: 'none' }}>
                  Lihat Menu Siap Saji
                </span>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {form.features.map((feat, i) => (
                  <li key={i} style={{ fontSize: '12px', color: '#334155', background: '#fff', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    ❄ {feat}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <style suppressHydrationWarning>{`
        .frozen-toggle-row {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 18px;
        }
        .frozen-switch-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: #f8fafc;
          cursor: pointer;
        }
        .frozen-switch-item input {
          width: 18px;
          height: 18px;
          margin-top: 2px;
          accent-color: #ff6b35;
          cursor: pointer;
        }
        .frozen-switch-item strong {
          display: block;
          font-size: 13px;
          color: #0f172a;
        }
        .frozen-switch-item span {
          display: block;
          font-size: 12px;
          color: #64748b;
          margin-top: 2px;
        }
        .frozen-preview-box {
          padding: 24px 18px;
          border-radius: 14px;
          background: linear-gradient(180deg, #fffdf9 0%, #f0f9ff 100%);
          border: 1px solid #e2e8f0;
          text-align: center;
        }
      `}</style>
    </>
  );
}
