'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ImageUpload from '../ImageUpload';

interface HeroSlide {
  id: string;
  product_name: string;
  image: string;
  sort_order: number;
  is_active: boolean;
}

interface HeroListProps {
  initialItems: HeroSlide[];
  deleteSlide: (id: string) => Promise<{ ok: boolean; error?: string }>;
  saveSlide: (formData: FormData) => Promise<{ ok: boolean; item?: HeroSlide; error?: string }>;
}

export default function HeroList({ initialItems, deleteSlide, saveSlide }: HeroListProps) {
  const router = useRouter();
  const [items, setItems] = useState<HeroSlide[]>(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState<HeroSlide[]>(initialItems);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<HeroSlide | null>(null);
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

  const handleEdit = (item: HeroSlide) => { setEditingItem(item); setShowModal(true); };
  const handleAddNew = () => { setEditingItem(null); setShowModal(true); };

  const handleDelete = async (id: string) => {
    const prev = items;
    setItems((list) => list.filter((x) => x.id !== id));
    setConfirmDeleteId(null);
    const res = await deleteSlide(id);
    if (!res.ok) {
      setItems(prev);
      showToast(res.error || 'Gagal menghapus slide', 'error');
      return;
    }
    showToast('Slide dihapus', 'success');
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    const res = await saveSlide(fd);
    setSaving(false);

    if (!res.ok || !res.item) {
      showToast(res.error || 'Gagal menyimpan slide', 'error');
      return;
    }

    const saved = res.item;
    if (editingItem) {
      setItems((list) => list.map((x) => (x.id === editingItem.id ? saved : x)).sort((a, b) => a.sort_order - b.sort_order));
    } else {
      setItems((list) => [...list, saved].sort((a, b) => a.sort_order - b.sort_order));
    }
    setShowModal(false);
    showToast(`Slide ${editingItem ? 'diperbarui' : 'ditambahkan'}`, 'success');
    router.refresh();
  };

  return (
    <>
      <div className="admin-card">
        <div className="admin-card-header">
          <div className="admin-card-title">{items.length} slide(s)</div>
          <button type="button" onClick={handleAddNew} className="admin-btn admin-btn-primary">
            + Tambah Slide
          </button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '76px' }}>Gambar</th>
                <th>Nama Produk</th>
                <th>Urutan</th>
                <th>Status</th>
                <th style={{ width: '170px', textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>Belum ada slide</td></tr>
              ) : items.map((item) => (
                <tr key={item.id}>
                  <td><img src={item.image} alt={item.product_name} style={{ width: '52px', height: '38px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #f1f5f9' }} /></td>
                  <td style={{ fontWeight: '700', color: '#0f172a' }}>{item.product_name}</td>
                  <td><span className="admin-badge admin-badge-neutral">#{item.sort_order}</span></td>
                  <td><span className={`admin-badge ${item.is_active ? 'admin-badge-success' : 'admin-badge-danger'}`}>{item.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    {confirmDeleteId === item.id ? (
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button type="button" onClick={() => void handleDelete(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                      </div>
                    ) : (
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button type="button" onClick={() => handleEdit(item)} className="admin-btn admin-btn-ghost admin-btn-sm">Edit</button>
                        <button type="button" onClick={() => setConfirmDeleteId(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">Hapus</button>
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
              <div className="admin-modal-title">{editingItem ? 'Edit Slide' : 'Tambah Slide Baru'}</div>
              <button type="button" className="admin-modal-close" onClick={() => setShowModal(false)} aria-label="Tutup">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <input type="hidden" name="id" value={editingItem?.id || ''} />
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label className="admin-label">Nama Produk *</label>
                  <input type="text" name="product_name" defaultValue={editingItem?.product_name || ''} required className="admin-input" />
                </div>
                <div className="admin-form-group">
                  <ImageUpload name="image" defaultValue={editingItem?.image || ''} folder="hero" label="Hero Image" required />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Urutan Tampil</label>
                  <input type="number" name="sort_order" min="0" defaultValue={editingItem?.sort_order ?? items.length} className="admin-input" />
                </div>
                <div className="admin-form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" name="is_active" className="admin-checkbox" defaultChecked={editingItem?.is_active ?? true} />
                    <span className="admin-label" style={{ margin: 0 }}>Slide Aktif</span>
                  </label>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="admin-btn admin-btn-ghost">Batal</button>
                <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">{saving ? 'Menyimpan...' : editingItem ? 'Simpan' : 'Buat'}</button>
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
