'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SocialLink } from '@/lib/site-settings';
import ImageUpload from '../ImageUpload';

type SocialLinkItem = SocialLink;

interface SettingsClientProps {
  initialPromoImage: string;
  initialContactInfo: { address: string; phone: string; email: string };
  initialSocialLinks: SocialLinkItem[];
  saveSettings: (payload: {
    promoImage: string;
    contactInfo: { address: string; phone: string; email: string };
    socialLinks: SocialLinkItem[];
  }) => Promise<{ ok: boolean; error?: string }>;
}

const ICON_OPTIONS = [
  { label: 'WhatsApp', value: 'fa-whatsapp' },
  { label: 'Instagram', value: 'fa-instagram' },
  { label: 'Motor / Delivery', value: 'fa-motorcycle' },
  { label: 'Makanan', value: 'fa-utensils' },
  { label: 'Lokasi', value: 'fa-map-marker-alt' },
  { label: 'Website', value: 'fa-globe' },
  { label: 'TikTok / Video', value: 'fa-video' },
  { label: 'Belanja', value: 'fa-shopping-bag' },
];

export default function SettingsClient({
  initialPromoImage,
  initialContactInfo,
  initialSocialLinks,
  saveSettings,
}: SettingsClientProps) {
  const router = useRouter();
  const [promoImage, setPromoImage] = useState(initialPromoImage);
  const [contactInfo, setContactInfo] = useState(initialContactInfo);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(initialSocialLinks);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const updateLink = (idx: number, patch: Partial<SocialLinkItem>) => {
    setSocialLinks((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const addLink = () => {
    setSocialLinks((prev) => [
      ...prev,
      { name: 'Link Baru', url: 'https://', icon: 'fa-globe', color: '#FF6B35' },
    ]);
  };

  const moveLink = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= socialLinks.length) return;
    const next = [...socialLinks];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved!);
    setSocialLinks(next);
  };

  const removeLink = (idx: number) => {
    setSocialLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const addDestination = (linkIdx: number) => {
    setSocialLinks((prev) =>
      prev.map((link, i) =>
        i === linkIdx
          ? {
              ...link,
              destinations: [
                ...(link.destinations ?? []),
                { name: `Pilihan ${(link.destinations?.length ?? 0) + 1}`, url: 'https://' },
              ],
            }
          : link,
      ),
    );
  };

  const updateDestination = (
    linkIdx: number,
    destinationIdx: number,
    patch: Partial<NonNullable<SocialLinkItem['destinations']>[number]>,
  ) => {
    setSocialLinks((prev) =>
      prev.map((link, i) =>
        i === linkIdx
          ? {
              ...link,
              destinations: (link.destinations ?? []).map((destination, j) =>
                j === destinationIdx ? { ...destination, ...patch } : destination,
              ),
            }
          : link,
      ),
    );
  };

  const removeDestination = (linkIdx: number, destinationIdx: number) => {
    setSocialLinks((prev) =>
      prev.map((link, i) =>
        i === linkIdx
          ? {
              ...link,
              destinations: (link.destinations ?? []).filter((_, j) => j !== destinationIdx),
            }
          : link,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const cleanedLinks = socialLinks
      .map((l) => ({
        name: l.name.trim(),
        url: l.url.trim(),
        icon: l.icon.trim() || 'fa-globe',
        color: l.color || '#FF6B35',
        destinations: l.destinations
          ?.map((destination) => ({
            name: destination.name.trim(),
            url: destination.url.trim(),
          }))
          .filter((destination) => destination.name && destination.url),
      }))
      .filter((l) => l.name && l.url);

    const res = await saveSettings({
      promoImage: promoImage.trim(),
      contactInfo: {
        address: contactInfo.address.trim(),
        phone: contactInfo.phone.trim(),
        email: contactInfo.email.trim(),
      },
      socialLinks: cleanedLinks,
    });
    setSaving(false);

    if (res.ok) {
      setSocialLinks(cleanedLinks);
      showToast('Semua pengaturan situs berhasil disimpan!', 'success');
      router.refresh();
    } else {
      showToast(res.error || 'Gagal menyimpan pengaturan', 'error');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="admin-card">
        <div className="admin-card-header">
          <div className="admin-card-title">Poster Promo Popup</div>
        </div>
        <div className="admin-card-body">
          <ImageUpload
            name="promo_image"
            defaultValue={promoImage}
            folder="promo"
            label="Gambar Promo"
            onChange={(url) => setPromoImage(url)}
          />
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <div className="admin-card-title">Informasi Kontak</div>
        </div>
        <div className="admin-card-body">
          <div className="admin-grid-2">
            <div className="admin-form-group">
              <label className="admin-label">Alamat</label>
              <input
                type="text"
                value={contactInfo.address}
                onChange={(e) => setContactInfo({ ...contactInfo, address: e.target.value })}
                className="admin-input"
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-label">Telepon / WhatsApp Utama</label>
              <input
                type="text"
                value={contactInfo.phone}
                onChange={(e) => setContactInfo({ ...contactInfo, phone: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>
          <div className="admin-form-group" style={{ marginBottom: 0 }}>
            <label className="admin-label">Email</label>
            <input
              type="email"
              value={contactInfo.email}
              onChange={(e) => setContactInfo({ ...contactInfo, email: e.target.value })}
              className="admin-input"
            />
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <div className="admin-card-title">Tautan Sosial &amp; Halaman /link</div>
            <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
              Kelola tautan /link dan footer. Tambahkan beberapa tujuan agar satu tombol, seperti WhatsApp, bisa memuat beberapa nomor admin.
            </p>
          </div>
          <button type="button" onClick={addLink} className="admin-btn admin-btn-ghost admin-btn-sm">
            + Tambah Link
          </button>
        </div>
        <div className="admin-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <style>{`
            .settings-link-item {
              padding: 10px;
              border-radius: 12px;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
            }
            .settings-link-row {
              display: grid;
              grid-template-columns: auto 1fr 1.6fr 140px auto auto;
              gap: 8px;
              align-items: center;
            }
            @media (max-width: 768px) {
              .settings-link-row {
                grid-template-columns: 1fr 1fr;
              }
            }
            .settings-link-destinations {
              display: flex;
              flex-direction: column;
              gap: 8px;
              margin: 10px 0 0 30px;
              padding: 10px 12px;
              border-left: 2px solid #dbeafe;
              background: rgba(255, 255, 255, 0.72);
              border-radius: 0 10px 10px 0;
            }
            .settings-link-destinations-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 10px;
              color: #475569;
              font-size: 12px;
              font-weight: 700;
            }
            .settings-link-destination-row {
              display: grid;
              grid-template-columns: minmax(100px, 0.7fr) minmax(160px, 1.5fr) auto;
              gap: 8px;
              align-items: center;
            }
            @media (max-width: 600px) {
              .settings-link-destination-row {
                grid-template-columns: 1fr;
              }
              .settings-link-destinations {
                margin-left: 0;
              }
            }
          `}</style>
          {socialLinks.map((link, i) => (
            <div key={i} className="settings-link-item">
              <div className="settings-link-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button type="button" className="admin-btn-icon" style={{ width: '22px', height: '18px' }} disabled={i === 0} onClick={() => moveLink(i, -1)} aria-label="Naikkan">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>
                  </button>
                  <button type="button" className="admin-btn-icon" style={{ width: '22px', height: '18px' }} disabled={i === socialLinks.length - 1} onClick={() => moveLink(i, 1)} aria-label="Turunkan">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                  </button>
                </div>
                <input
                  type="text"
                  value={link.name}
                  onChange={(e) => updateLink(i, { name: e.target.value })}
                  placeholder="Nama"
                  className="admin-input"
                />
                <input
                  type="text"
                  value={link.url}
                  onChange={(e) => updateLink(i, { url: e.target.value })}
                  placeholder="https://... atau /outlet"
                  className="admin-input"
                />
                <select
                  value={link.icon}
                  onChange={(e) => updateLink(i, { icon: e.target.value })}
                  className="admin-select"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                  {!ICON_OPTIONS.some((o) => o.value === link.icon) && (
                    <option value={link.icon}>{link.icon}</option>
                  )}
                </select>
                <input
                  type="color"
                  value={link.color}
                  onChange={(e) => updateLink(i, { color: e.target.value })}
                  style={{ width: '36px', height: '36px', padding: '2px', borderRadius: '8px', border: '1px solid #d1d5db', cursor: 'pointer' }}
                  title="Warna aksen"
                />
                <button
                  type="button"
                  onClick={() => removeLink(i)}
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  aria-label={`Hapus ${link.name}`}
                >
                  Hapus
                </button>
              </div>
              <div className="settings-link-destinations">
                <div className="settings-link-destinations-header">
                  <span>Pilihan tujuan (opsional)</span>
                  <button type="button" onClick={() => addDestination(i)} className="admin-btn admin-btn-ghost admin-btn-sm">
                    + Tambah pilihan
                  </button>
                </div>
                {link.destinations?.map((destination, destinationIdx) => (
                  <div key={destinationIdx} className="settings-link-destination-row">
                    <input
                      type="text"
                      value={destination.name}
                      onChange={(e) => updateDestination(i, destinationIdx, { name: e.target.value })}
                      placeholder="Label, mis. Admin 1"
                      className="admin-input"
                      aria-label={`Nama pilihan ${destinationIdx + 1} untuk ${link.name}`}
                    />
                    <input
                      type="text"
                      value={destination.url}
                      onChange={(e) => updateDestination(i, destinationIdx, { url: e.target.value })}
                      placeholder="https://wa.me/628..."
                      className="admin-input"
                      aria-label={`URL pilihan ${destinationIdx + 1} untuk ${link.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeDestination(i, destinationIdx)}
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      aria-label={`Hapus pilihan ${destination.name || destinationIdx + 1}`}
                    >
                      Hapus
                    </button>
                  </div>
                ))}
                {(!link.destinations || link.destinations.length === 0) && (
                  <span style={{ color: '#64748b', fontSize: '11px' }}>
                    Tambahkan beberapa nomor atau URL; tombol tautan akan membuka menu pilihan.
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="submit" disabled={saving} className="admin-btn admin-btn-primary" style={{ padding: '12px 28px', fontSize: '14px' }}>
          {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
        </button>
      </div>

      {toast && (
        <div className={`admin-toast ${toast.type}`}>
          <span>{toast.message}</span>
        </div>
      )}
    </form>
  );
}
