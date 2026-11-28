'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Outlet } from '@/lib/order';
import ImageUpload from '../ImageUpload';

interface OutletListProps {
  initialItems: Outlet[];
  deleteOutlet: (id: string) => Promise<{ ok: boolean; error?: string }>;
  saveOutlet: (formData: FormData) => Promise<{ ok: boolean; item?: Outlet; error?: string }>;
  toggleOutletActive: (id: string, nextActive: boolean) => Promise<{ ok: boolean; error?: string }>;
}

export default function OutletList({ initialItems, deleteOutlet, saveOutlet, toggleOutletActive }: OutletListProps) {
  const router = useRouter();
  const [items, setItems] = useState<Outlet[]>(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState<Outlet[]>(initialItems);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Outlet | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const handleEdit = (item: Outlet) => {
    setEditingItem(item);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingItem(null);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    const prev = items;
    setItems((list) => list.filter((x) => x.id !== id));
    setConfirmDeleteId(null);
    const res = await deleteOutlet(id);
    if (!res.ok) {
      setItems(prev);
      showToast(res.error || 'Gagal menghapus outlet', 'error');
      return;
    }
    showToast('Outlet dihapus', 'success');
    router.refresh();
  };

  const handleToggleActive = async (item: Outlet) => {
    if (!item.id) return;
    const prevVal = item.is_active !== false;
    const nextVal = !prevVal;
    setItems((list) => list.map((x) => (x.id === item.id ? { ...x, is_active: nextVal } : x)));
    const res = await toggleOutletActive(item.id, nextVal);
    if (!res.ok) {
      setItems((list) => list.map((x) => (x.id === item.id ? { ...x, is_active: prevVal } : x)));
      showToast(res.error || 'Gagal mengubah status outlet', 'error');
      return;
    }
    showToast(nextVal ? 'Outlet diaktifkan' : 'Outlet dinonaktifkan', 'success');
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    const res = await saveOutlet(fd);
    setSaving(false);

    if (!res.ok || !res.item) {
      showToast(res.error || 'Gagal menyimpan outlet', 'error');
      return;
    }

    const saved = res.item;
    if (editingItem) {
      setItems((list) =>
        list
          .map((x) => (x.id === editingItem.id ? saved : x))
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
      );
    } else {
      setItems((list) =>
        [...list, saved].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
      );
    }
    setShowModal(false);
    showToast(`Outlet ${editingItem ? 'diperbarui' : 'ditambahkan'}`, 'success');
    router.refresh();
  };

  return (
    <>
      <div className="admin-card">
        <div className="admin-card-header">
          <div className="admin-card-title">{items.length} outlet(s)</div>
          <button type="button" onClick={handleAddNew} className="admin-btn admin-btn-primary">
            + Tambah Outlet
          </button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Outlet</th>
                <th>Alamat</th>
                <th>WhatsApp / Telp</th>
                <th>Jam Buka</th>
                <th>Urutan</th>
                <th>Status</th>
                <th style={{ width: '170px', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>Belum ada outlet</td></tr>
              ) : items.map((item) => (
                <tr key={item.id || item.slug}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {item.image && <img src={item.image} alt={item.name} style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #f1f5f9' }} />}
                      <div>
                        <div style={{ fontWeight: '700', color: '#0f172a' }}>{item.name}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>/{item.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ maxWidth: '220px' }}><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>{item.address}</span></td>
                  <td>{item.phone}</td>
                  <td style={{ fontSize: '12px' }}>{item.hours}</td>
                  <td><span className="admin-badge admin-badge-neutral">#{item.sort_order ?? 0}</span></td>
                  <td>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(item)}
                      className={`admin-badge ${item.is_active !== false ? 'admin-badge-success' : 'admin-badge-danger'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      {item.is_active !== false ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {confirmDeleteId === item.id ? (
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button type="button" onClick={() => item.id && void handleDelete(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                      </div>
                    ) : (
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button type="button" onClick={() => handleEdit(item)} className="admin-btn admin-btn-ghost admin-btn-sm">Edit</button>
                        {item.id && (
                          <button type="button" onClick={() => setConfirmDeleteId(item.id!)} className="admin-btn admin-btn-danger admin-btn-sm">Hapus</button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div className="admin-modal-title">{editingItem ? 'Edit Outlet' : 'Tambah Outlet Baru'}</div>
              <button type="button" className="admin-modal-close" onClick={() => setShowModal(false)} aria-label="Tutup">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <input type="hidden" name="id" value={editingItem?.id || ''} />
              <div className="admin-modal-body">
                <div className="admin-grid-2">
                  <div className="admin-form-group">
                    <label className="admin-label">Nama Outlet *</label>
                    <input type="text" name="name" defaultValue={editingItem?.name || ''} required className="admin-input" />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Slug (URL) *</label>
                    <input type="text" name="slug" defaultValue={editingItem?.slug || ''} required className="admin-input" placeholder="depok" />
                  </div>
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Alamat Lengkap *</label>
                  <textarea name="address" defaultValue={editingItem?.address || ''} required rows={2} className="admin-textarea" />
                </div>
                <div className="admin-grid-3">
                  <div className="admin-form-group">
                    <label className="admin-label">Jam Operasional *</label>
                    <input type="text" name="hours" defaultValue={editingItem?.hours || 'Setiap Hari: 10.00 - 21.00 WIB'} required className="admin-input" />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">WhatsApp / Telp *</label>
                    <input type="text" name="phone" defaultValue={editingItem?.phone || ''} required className="admin-input" placeholder="08..." />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Urutan</label>
                    <input type="number" name="sort_order" min="0" defaultValue={editingItem?.sort_order ?? items.length} className="admin-input" />
                  </div>
                </div>
                <div className="admin-form-group">
                  <ImageUpload name="image" defaultValue={editingItem?.image || ''} folder="outlets" label="Foto Outlet" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Deskripsi</label>
                  <textarea name="description" defaultValue={editingItem?.description || ''} rows={2} className="admin-textarea" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Google Maps Embed URL</label>
                  <textarea name="map_url" defaultValue={editingItem?.map_url || ''} rows={2} className="admin-textarea" placeholder="https://www.google.com/maps/embed?..." />
                </div>
                <div className="admin-form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" name="is_active" className="admin-checkbox" defaultChecked={editingItem?.is_active ?? true} />
                    <span className="admin-label" style={{ margin: 0 }}>Outlet Aktif (muncul di checkout)</span>
                  </label>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="admin-btn admin-btn-ghost">Batal</button>
                <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan' : 'Buat Outlet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`admin-toast ${toast.type}`}>
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
