'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { MenuItem } from '@/lib/order';
import ImageUpload from '../ImageUpload';

interface MenuListProps {
  initialItems: MenuItem[];
  initialCategories: string[];
  deleteMenu: (id: string) => Promise<{ ok: boolean; error?: string }>;
  saveMenu: (formData: FormData) => Promise<{ ok: boolean; item?: MenuItem; error?: string }>;
  toggleMenuFlag: (id: string, field: 'is_best_seller' | 'is_available', value: boolean) => Promise<{ ok: boolean; error?: string }>;
  reorderMenu: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  saveCategories: (categories: string[]) => Promise<{ ok: boolean; categories?: string[]; error?: string }>;
  renameCategory: (oldName: string, newName: string) => Promise<{ ok: boolean; categories?: string[]; error?: string }>;
  deleteCategory: (name: string, reassignTo?: string) => Promise<{ ok: boolean; categories?: string[]; error?: string }>;
}

export default function MenuList({
  initialItems,
  initialCategories,
  deleteMenu,
  saveMenu,
  toggleMenuFlag,
  reorderMenu,
  saveCategories,
  renameCategory,
  deleteCategory,
}: MenuListProps) {
  const router = useRouter();
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [showModal, setShowModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [errors, setErrors] = useState<{ name?: string; price?: string; image?: string; category?: string }>({});
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [addingInlineCat, setAddingInlineCat] = useState(false);
  const [inlineCatName, setInlineCatName] = useState('');

  // Reordering state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [savingItem, setSavingItem] = useState(false);

  // Category manager state
  const [newCatInput, setNewCatInput] = useState('');
  const [renamingCat, setRenamingCat] = useState<string | null>(null);
  const [renameCatValue, setRenameCatValue] = useState('');
  const [deletingCat, setDeletingCat] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState('');
  const [catBusy, setCatBusy] = useState(false);

  const [prevInitialItems, setPrevInitialItems] = useState<MenuItem[]>(initialItems);
  const [prevInitialCategories, setPrevInitialCategories] = useState<string[]>(initialCategories);

  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }

  if (prevInitialCategories !== initialCategories) {
    setPrevInitialCategories(initialCategories);
    setCategories(initialCategories);
  }

  useEffect(() => {
    if (showModal && nameInputRef.current) {
      setTimeout(() => nameInputRef.current?.focus(), 80);
    }
  }, [showModal]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      const cat = item.category || 'Lainnya';
      map[cat] = (map[cat] || 0) + 1;
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q);
      const matchCat = filterCategory === 'all' || item.category === filterCategory;
      return matchSearch && matchCat;
    });
  }, [items, searchQuery, filterCategory]);

  const persistOrder = async (nextItems: MenuItem[], previousItems: MenuItem[]) => {
    const indexed = nextItems.map((it, idx) => ({ ...it, sort_order: idx }));
    setItems(indexed);
    setSavingOrder(true);
    try {
      const res = await reorderMenu(indexed.map((it) => it.id));
      if (!res.ok) {
        setItems(previousItems);
        showToast(res.error || 'Gagal menyimpan urutan menu', 'error');
      } else {
        showToast('Urutan menu berhasil diperbarui', 'success');
        router.refresh();
      }
    } catch {
      setItems(previousItems);
      showToast('Gagal menyimpan urutan menu', 'error');
    } finally {
      setSavingOrder(false);
    }
  };

  const moveItemByDelta = async (id: string, delta: -1 | 1) => {
    const visibleIndex = filtered.findIndex((it) => it.id === id);
    const targetVisibleIndex = visibleIndex + delta;
    if (visibleIndex < 0 || targetVisibleIndex < 0 || targetVisibleIndex >= filtered.length) return;

    const targetItem = filtered[targetVisibleIndex]!;
    const fromFullIdx = items.findIndex((it) => it.id === id);
    const toFullIdx = items.findIndex((it) => it.id === targetItem.id);
    if (fromFullIdx < 0 || toFullIdx < 0) return;

    const previous = items;
    const updated = [...items];
    const [moved] = updated.splice(fromFullIdx, 1);
    updated.splice(toFullIdx, 0, moved!);
    await persistOrder(updated, previous);
  };

  const moveItemToPosition = async (id: string, targetOneBasedPos: number) => {
    const fromIdx = items.findIndex((it) => it.id === id);
    if (fromIdx < 0) return;
    const clampedIndex = Math.max(0, Math.min(items.length - 1, targetOneBasedPos - 1));
    if (clampedIndex === fromIdx) return;

    const previous = items;
    const updated = [...items];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(clampedIndex, 0, moved!);
    await persistOrder(updated, previous);
  };

  const handleDropOnRow = async (targetId: string) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }

    const fromIdx = items.findIndex((it) => it.id === draggingId);
    const toIdx = items.findIndex((it) => it.id === targetId);
    setDraggingId(null);
    setDragOverId(null);
    if (fromIdx < 0 || toIdx < 0) return;

    const previous = items;
    const updated = [...items];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved!);
    await persistOrder(updated, previous);
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setSelectedCategory(item.category || categories[0] || 'Mix');
    setAddingInlineCat(false);
    setInlineCatName('');
    setErrors({});
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingItem(null);
    setSelectedCategory(
      filterCategory !== 'all' ? filterCategory : categories[0] || 'Mix',
    );
    setAddingInlineCat(false);
    setInlineCatName('');
    setErrors({});
    setShowModal(true);
  };

  const handleInlineAddCategory = async () => {
    const name = inlineCatName.trim();
    if (!name) return;
    if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      const existing = categories.find((c) => c.toLowerCase() === name.toLowerCase())!;
      setSelectedCategory(existing);
      setAddingInlineCat(false);
      setInlineCatName('');
      return;
    }

    const next = [...categories, name];
    setCategories(next);
    setSelectedCategory(name);
    setAddingInlineCat(false);
    setInlineCatName('');
    const res = await saveCategories(next);
    if (res.ok) {
      showToast(`Kategori "${name}" ditambahkan`, 'success');
    }
  };

  const handleDelete = async (id: string) => {
    const previous = items;
    setItems((prev) => prev.filter((item) => item.id !== id));
    setConfirmDeleteId(null);
    const res = await deleteMenu(id);
    if (!res.ok) {
      setItems(previous);
      showToast(res.error || 'Gagal menghapus menu', 'error');
      return;
    }
    showToast('Menu berhasil dihapus', 'success');
    router.refresh();
  };

  const handleQuickToggle = async (
    item: MenuItem,
    field: 'is_best_seller' | 'is_available',
  ) => {
    const currentVal = field === 'is_available' ? item.is_available !== false : Boolean(item.is_best_seller);
    const nextVal = !currentVal;

    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, [field]: nextVal } : it)),
    );

    const res = await toggleMenuFlag(item.id, field, nextVal);
    if (!res.ok) {
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, [field]: currentVal } : it)),
      );
      showToast(res.error || 'Gagal memperbarui status', 'error');
      return;
    }
    showToast('Status menu diperbarui', 'success');
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingItem) return;
    const fd = new FormData(e.currentTarget);

    const name = String(fd.get('name') || '').trim();
    const price = Number(fd.get('price'));
    const image = String(fd.get('image') || '').trim();
    const category = selectedCategory.trim();
    fd.set('category', category);

    const newErrors: typeof errors = {};
    if (!name || name.length < 2) newErrors.name = 'Nama minimal 2 karakter';
    if (!category) newErrors.category = 'Kategori wajib dipilih';
    if (!Number.isFinite(price) || price <= 0) newErrors.price = 'Harga harus lebih dari 0';
    if (!image) newErrors.image = 'Gambar wajib diisi';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSavingItem(true);
    try {
      const res = await saveMenu(fd);
      if (!res.ok || !res.item) {
        showToast(res.error || 'Gagal menyimpan menu', 'error');
        return;
      }

      const saved = res.item;
      if (editingItem) {
        setItems((prev) =>
          prev
            .map((i) => (i.id === editingItem.id ? saved : i))
            .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
        );
      } else {
        setItems((prev) =>
          [...prev, saved].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
        );
      }

      if (!categories.includes(category)) {
        setCategories((prev) => [...prev, category]);
      }

      setShowModal(false);
      showToast(`Menu ${editingItem ? 'diperbarui' : 'ditambahkan'}`, 'success');
      router.refresh();
    } catch {
      showToast('Gagal menyimpan menu', 'error');
    } finally {
      setSavingItem(false);
    }
  };

  // Category modal handlers
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatInput.trim();
    if (!trimmed || catBusy) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      showToast('Kategori sudah ada', 'error');
      return;
    }
    setCatBusy(true);
    const next = [...categories, trimmed];
    const res = await saveCategories(next);
    setCatBusy(false);
    if (res.ok) {
      setCategories(res.categories || next);
      setNewCatInput('');
      showToast(`Kategori "${trimmed}" ditambahkan`, 'success');
      router.refresh();
    } else {
      showToast(res.error || 'Gagal menambah kategori', 'error');
    }
  };

  const handleMoveCategory = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= categories.length || catBusy) return;
    const next = [...categories];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved!);
    setCategories(next);
    setCatBusy(true);
    const res = await saveCategories(next);
    setCatBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Gagal mengubah urutan kategori', 'error');
    } else {
      showToast('Urutan kategori diperbarui', 'success');
      router.refresh();
    }
  };

  const handleConfirmRenameCategory = async (oldName: string) => {
    const trimmed = renameCatValue.trim();
    if (!trimmed || trimmed === oldName || catBusy) {
      setRenamingCat(null);
      return;
    }
    setCatBusy(true);
    const res = await renameCategory(oldName, trimmed);
    setCatBusy(false);
    if (res.ok) {
      setCategories(res.categories || categories.map((c) => (c === oldName ? trimmed : c)));
      setItems((prev) =>
        prev.map((it) => (it.category === oldName ? { ...it, category: trimmed } : it)),
      );
      if (filterCategory === oldName) setFilterCategory(trimmed);
      setRenamingCat(null);
      showToast(`Kategori diubah menjadi "${trimmed}"`, 'success');
      router.refresh();
    } else {
      showToast(res.error || 'Gagal mengubah nama kategori', 'error');
    }
  };

  const handleDeleteCategory = async (name: string) => {
    if (catBusy) return;
    const usedCount = categoryCounts[name] || 0;
    if (usedCount > 0 && !reassignTarget) {
      showToast('Pilih kategori pengganti terlebih dahulu', 'error');
      return;
    }
    setCatBusy(true);
    const res = await deleteCategory(name, reassignTarget || undefined);
    setCatBusy(false);
    if (res.ok) {
      setCategories(res.categories || categories.filter((c) => c !== name));
      if (usedCount > 0 && reassignTarget) {
        setItems((prev) =>
          prev.map((it) => (it.category === name ? { ...it, category: reassignTarget } : it)),
        );
      }
      if (filterCategory === name) setFilterCategory('all');
      setDeletingCat(null);
      setReassignTarget('');
      showToast(`Kategori "${name}" dihapus`, 'success');
      router.refresh();
    } else {
      showToast(res.error || 'Gagal menghapus kategori', 'error');
    }
  };

  return (
    <>
      <div className="admin-stat-grid" style={{ marginBottom: '20px' }}>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(255,107,53,0.1)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF6B35" strokeWidth="2"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{items.length}</div>
            <div className="admin-stat-label">Total Menu</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(59,130,246,0.1)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2"><path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{categories.length}</div>
            <div className="admin-stat-label">Kategori</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{items.filter((i) => i.is_best_seller).length}</div>
            <div className="admin-stat-label">Best Seller</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{items.filter((i) => i.is_available !== false).length}</div>
            <div className="admin-stat-label">Menu Tersedia</div>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
              <input
                type="text"
                placeholder="Cari nama atau deskripsi menu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="admin-input"
                style={{ width: '240px', maxWidth: '100%' }}
              />
              {savingOrder && (
                <span className="admin-badge admin-badge-info">Menyimpan urutan...</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowCategoryModal(true)}
                className="admin-btn admin-btn-ghost"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"/></svg>
                Kelola Kategori ({categories.length})
              </button>
              <button type="button" onClick={handleAddNew} className="admin-btn admin-btn-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                Tambah Menu
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={`admin-pill ${filterCategory === 'all' ? 'active' : ''}`}
              onClick={() => setFilterCategory('all')}
            >
              Semua ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`admin-pill ${filterCategory === cat ? 'active' : ''}`}
                onClick={() => setFilterCategory(cat)}
              >
                {cat} ({categoryCounts[cat] || 0})
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="admin-empty">
            <p style={{ marginBottom: '12px' }}>Tidak ada menu yang cocok.</p>
            <button type="button" onClick={handleAddNew} className="admin-btn admin-btn-primary admin-btn-sm">
              Tambah Menu Baru
            </button>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: '118px' }}>Urutan</th>
                  <th style={{ width: '64px' }}>Foto</th>
                  <th>Nama Menu</th>
                  <th>Kategori</th>
                  <th>Harga</th>
                  <th>Best Seller</th>
                  <th>Stok</th>
                  <th style={{ width: '190px', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => {
                  const fullPos = items.findIndex((x) => x.id === item.id) + 1;
                  const isAvailable = item.is_available !== false;
                  const isDragging = draggingId === item.id;
                  const isDragOver = dragOverId === item.id && draggingId !== item.id;

                  return (
                    <tr
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggingId(item.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverId !== item.id) setDragOverId(item.id);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        void handleDropOnRow(item.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverId(null);
                      }}
                      className={`admin-drag-row${isDragging ? ' dragging' : ''}${isDragOver ? ' drag-over' : ''}`}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span className="admin-drag-handle" title="Tarik untuk mengubah urutan">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                              <circle cx="9" cy="5" r="1.7" /><circle cx="15" cy="5" r="1.7" />
                              <circle cx="9" cy="12" r="1.7" /><circle cx="15" cy="12" r="1.7" />
                              <circle cx="9" cy="19" r="1.7" /><circle cx="15" cy="19" r="1.7" />
                            </svg>
                          </span>
                          <select
                            aria-label={`Posisi urutan ${item.name}`}
                            value={fullPos}
                            disabled={savingOrder}
                            onChange={(e) => void moveItemToPosition(item.id, Number(e.target.value))}
                            style={{
                              width: '48px',
                              padding: '4px 2px',
                              fontSize: '12px',
                              fontWeight: 700,
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              background: '#f8fafc',
                              color: '#334155',
                              cursor: 'pointer',
                            }}
                          >
                            {items.map((_, posIdx) => (
                              <option key={posIdx + 1} value={posIdx + 1}>
                                #{posIdx + 1}
                              </option>
                            ))}
                          </select>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <button
                              type="button"
                              className="admin-btn-icon"
                              style={{ width: '22px', height: '18px' }}
                              disabled={idx === 0 || savingOrder}
                              onClick={() => void moveItemByDelta(item.id, -1)}
                              title="Naikkan urutan"
                              aria-label={`Naikkan ${item.name}`}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>
                            </button>
                            <button
                              type="button"
                              className="admin-btn-icon"
                              style={{ width: '22px', height: '18px' }}
                              disabled={idx === filtered.length - 1 || savingOrder}
                              onClick={() => void moveItemByDelta(item.id, 1)}
                              title="Turunkan urutan"
                              aria-label={`Turunkan ${item.name}`}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td>
                        <img
                          src={item.image || '/img/DimsumMentai.jpeg'}
                          alt={item.name}
                          style={{ width: '46px', height: '46px', objectFit: 'cover', borderRadius: '9px', border: '1px solid #e2e8f0' }}
                        />
                      </td>
                      <td>
                        <div style={{ fontWeight: '700', color: '#0f172a' }}>{item.name}</div>
                        {item.description && (
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td><span className="admin-badge admin-badge-info">{item.category}</span></td>
                      <td style={{ fontWeight: '700', whiteSpace: 'nowrap' }}>Rp {Number(item.price).toLocaleString('id-ID')}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => void handleQuickToggle(item, 'is_best_seller')}
                          className={`admin-badge ${item.is_best_seller ? 'admin-badge-warning' : 'admin-badge-neutral'}`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          title="Klik untuk ubah status Best Seller"
                        >
                          {item.is_best_seller ? '★ Best Seller' : 'Regular'}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => void handleQuickToggle(item, 'is_available')}
                          className={`admin-badge ${isAvailable ? 'admin-badge-success' : 'admin-badge-danger'}`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          title="Klik untuk ubah ketersediaan stok"
                        >
                          {isAvailable ? 'Tersedia' : 'Habis'}
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {confirmDeleteId === item.id ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fef2f2', padding: '5px 10px', borderRadius: '8px', border: '1px solid #fecaca' }}>
                            <span style={{ fontSize: '12px', color: '#dc2626', fontWeight: 600 }}>Hapus?</span>
                            <button type="button" onClick={() => void handleDelete(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                            <button type="button" onClick={() => setConfirmDeleteId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                          </div>
                        ) : (
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button type="button" onClick={() => handleEdit(item)} className="admin-btn admin-btn-ghost admin-btn-sm">
                              Edit
                            </button>
                            <button type="button" onClick={() => setConfirmDeleteId(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">
                              Hapus
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Menu */}
      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div className="admin-modal-title">{editingItem ? 'Edit Menu' : 'Tambah Menu Baru'}</div>
              <button type="button" className="admin-modal-close" onClick={() => setShowModal(false)} aria-label="Tutup">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <input type="hidden" name="id" value={editingItem?.id || ''} />
              <div className="admin-modal-body">
                <div className="admin-grid-2">
                  <div className="admin-form-group">
                    <label className="admin-label">Nama Menu *</label>
                    <input
                      ref={nameInputRef}
                      type="text"
                      name="name"
                      defaultValue={editingItem?.name || ''}
                      className={`admin-input ${errors.name ? 'error' : ''}`}
                      placeholder="Contoh: Dimsum Mentai 8 pcs"
                    />
                    {errors.name && <div className="admin-error-text">{errors.name}</div>}
                  </div>

                  <div className="admin-form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="admin-label" style={{ marginBottom: 0 }}>Kategori *</label>
                      <button
                        type="button"
                        onClick={() => setAddingInlineCat((v) => !v)}
                        style={{ background: 'none', border: 'none', color: '#FF6B35', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {addingInlineCat ? 'Batal' : '+ Kategori Baru'}
                      </button>
                    </div>
                    {addingInlineCat ? (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          value={inlineCatName}
                          onChange={(e) => setInlineCatName(e.target.value)}
                          placeholder="Nama kategori baru"
                          className="admin-input"
                        />
                        <button type="button" onClick={() => void handleInlineAddCategory()} className="admin-btn admin-btn-primary admin-btn-sm">
                          Tambah
                        </button>
                      </div>
                    ) : (
                      <select
                        name="category"
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="admin-select"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    )}
                    {errors.category && <div className="admin-error-text">{errors.category}</div>}
                  </div>
                </div>

                <div className="admin-grid-2">
                  <div className="admin-form-group">
                    <label className="admin-label">Harga (Rp) *</label>
                    <input
                      type="number"
                      name="price"
                      min="0"
                      defaultValue={editingItem?.price || ''}
                      className={`admin-input ${errors.price ? 'error' : ''}`}
                      placeholder="30000"
                    />
                    {errors.price && <div className="admin-error-text">{errors.price}</div>}
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Urutan Tampil (opsional)</label>
                    <input
                      type="number"
                      name="sort_order"
                      min="0"
                      defaultValue={editingItem?.sort_order ?? items.length}
                      className="admin-input"
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <ImageUpload
                    name="image"
                    defaultValue={editingItem?.image || ''}
                    folder="menu"
                    label="Foto Menu"
                    required
                    onChange={() => {
                      if (errors.image) setErrors((prev) => ({ ...prev, image: undefined }));
                    }}
                  />
                  {errors.image && <div className="admin-error-text">{errors.image}</div>}
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Deskripsi</label>
                  <textarea
                    name="description"
                    defaultValue={editingItem?.description || ''}
                    rows={3}
                    className="admin-textarea"
                    placeholder="Deskripsi singkat menu..."
                  />
                </div>

                <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      name="is_best_seller"
                      className="admin-checkbox"
                      defaultChecked={editingItem?.is_best_seller || false}
                    />
                    <span className="admin-label" style={{ margin: 0 }}>Tandai sebagai Best Seller</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      name="is_available"
                      className="admin-checkbox"
                      defaultChecked={editingItem ? editingItem.is_available !== false : true}
                    />
                    <span className="admin-label" style={{ margin: 0 }}>Menu Tersedia (Stok Ada)</span>
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="admin-btn admin-btn-ghost">Batal</button>
                <button type="submit" disabled={savingItem} className="admin-btn admin-btn-primary">
                  {savingItem ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Buat Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kelola Kategori */}
      {showCategoryModal && (
        <div className="admin-modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div className="admin-modal-title">Kelola Kategori Menu</div>
              <button type="button" className="admin-modal-close" onClick={() => setShowCategoryModal(false)} aria-label="Tutup">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="admin-modal-body">
              <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
                <input
                  type="text"
                  value={newCatInput}
                  onChange={(e) => setNewCatInput(e.target.value)}
                  placeholder="Tambah kategori baru (mis. Paket Hemat, Minuman)"
                  className="admin-input"
                />
                <button type="submit" disabled={catBusy || !newCatInput.trim()} className="admin-btn admin-btn-primary">
                  + Tambah
                </button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {categories.map((cat, idx) => {
                  const count = categoryCounts[cat] || 0;
                  const isRenaming = renamingCat === cat;
                  const isDeleting = deletingCat === cat;

                  return (
                    <div
                      key={cat}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '160px' }}>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <button
                              type="button"
                              className="admin-btn-icon"
                              style={{ width: '24px', height: '24px' }}
                              disabled={idx === 0 || catBusy}
                              onClick={() => void handleMoveCategory(idx, -1)}
                              title="Geser ke atas"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>
                            </button>
                            <button
                              type="button"
                              className="admin-btn-icon"
                              style={{ width: '24px', height: '24px' }}
                              disabled={idx === categories.length - 1 || catBusy}
                              onClick={() => void handleMoveCategory(idx, 1)}
                              title="Geser ke bawah"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                            </button>
                          </div>

                          {isRenaming ? (
                            <div style={{ display: 'flex', gap: '6px', flex: 1 }}>
                              <input
                                type="text"
                                value={renameCatValue}
                                onChange={(e) => setRenameCatValue(e.target.value)}
                                className="admin-input"
                                style={{ padding: '6px 10px' }}
                              />
                              <button
                                type="button"
                                disabled={catBusy}
                                onClick={() => void handleConfirmRenameCategory(cat)}
                                className="admin-btn admin-btn-success admin-btn-sm"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingCat(null)}
                                className="admin-btn admin-btn-ghost admin-btn-sm"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <>
                              <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '13.5px' }}>{cat}</span>
                              <span className="admin-badge admin-badge-neutral">{count} menu</span>
                            </>
                          )}
                        </div>

                        {!isRenaming && !isDeleting && (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingCat(cat);
                                setRenameCatValue(cat);
                                setDeletingCat(null);
                              }}
                              className="admin-btn admin-btn-ghost admin-btn-sm"
                            >
                              Ubah Nama
                            </button>
                            <button
                              type="button"
                              disabled={categories.length <= 1}
                              onClick={() => {
                                setDeletingCat(cat);
                                setRenamingCat(null);
                                const firstOther = categories.find((c) => c !== cat) || '';
                                setReassignTarget(firstOther);
                              }}
                              className="admin-btn admin-btn-danger admin-btn-sm"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>

                      {isDeleting && (
                        <div style={{ padding: '8px 10px', background: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {count > 0 ? (
                            <>
                              <span style={{ fontSize: '12px', color: '#991b1b', fontWeight: 600 }}>
                                {count} menu memakai kategori ini. Pindahkan ke kategori:
                              </span>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <select
                                  value={reassignTarget}
                                  onChange={(e) => setReassignTarget(e.target.value)}
                                  className="admin-select"
                                  style={{ flex: 1, minWidth: '140px', padding: '6px 10px' }}
                                >
                                  {categories.filter((c) => c !== cat).map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={catBusy}
                                  onClick={() => void handleDeleteCategory(cat)}
                                  className="admin-btn admin-btn-danger admin-btn-sm"
                                >
                                  Pindahkan &amp; Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingCat(null)}
                                  className="admin-btn admin-btn-ghost admin-btn-sm"
                                >
                                  Batal
                                </button>
                              </div>
                            </>
                          ) : (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '12px', color: '#991b1b', fontWeight: 600 }}>Hapus kategori &quot;{cat}&quot;?</span>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button type="button" disabled={catBusy} onClick={() => void handleDeleteCategory(cat)} className="admin-btn admin-btn-danger admin-btn-sm">Ya, Hapus</button>
                                <button type="button" onClick={() => setDeletingCat(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="admin-modal-footer">
              <button type="button" onClick={() => setShowCategoryModal(false)} className="admin-btn admin-btn-primary">Selesai</button>
            </div>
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
