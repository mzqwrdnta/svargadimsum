'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface ReviewItem {
  id: string;
  visitor_name: string;
  rating: number;
  comment: string | null;
  is_visible: boolean;
  created_at: string;
}

interface ReviewListProps {
  initialItems: ReviewItem[];
  deleteReview: (id: string) => Promise<{ ok: boolean; error?: string }>;
  toggleVisibility: (id: string, currentStatus: boolean) => Promise<{ ok: boolean; error?: string }>;
}

export default function ReviewList({ initialItems, deleteReview, toggleVisibility }: ReviewListProps) {
  const router = useRouter();
  const [items, setItems] = useState<ReviewItem[]>(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState<ReviewItem[]>(initialItems);
  const [filter, setFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const filtered = items.filter((item) => {
    if (filter === 'visible') return item.is_visible;
    if (filter === 'hidden') return !item.is_visible;
    return true;
  });

  const visibleCount = items.filter((i) => i.is_visible).length;
  const hiddenCount = items.filter((i) => !i.is_visible).length;

  const avgRating = items.length > 0
    ? (items.reduce((sum, i) => sum + i.rating, 0) / items.length).toFixed(1)
    : '0.0';

  const handleToggle = async (item: ReviewItem) => {
    const prev = items;
    const nextVisible = !item.is_visible;
    setItems((list) => list.map((r) => (r.id === item.id ? { ...r, is_visible: nextVisible } : r)));
    const res = await toggleVisibility(item.id, item.is_visible);
    if (!res.ok) {
      setItems(prev);
      showToast(res.error || 'Gagal memperbarui visibilitas', 'error');
      return;
    }
    showToast(nextVisible ? 'Review ditampilkan' : 'Review disembunyikan', 'success');
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    const prev = items;
    setItems((list) => list.filter((r) => r.id !== id));
    setConfirmDeleteId(null);
    const res = await deleteReview(id);
    if (!res.ok) {
      setItems(prev);
      showToast(res.error || 'Gagal menghapus review', 'error');
      return;
    }
    showToast('Review dihapus', 'success');
    router.refresh();
  };

  return (
    <>
      <div className="admin-stat-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(255,107,53,0.1)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{items.length}</div>
            <div className="admin-stat-label">Total Reviews</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{visibleCount}</div>
            <div className="admin-stat-label">Ditampilkan</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{hiddenCount}</div>
            <div className="admin-stat-label">Disembunyikan</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>
          </div>
          <div>
            <div className="admin-stat-value">{avgRating}</div>
            <div className="admin-stat-label">Rata-rata Rating</div>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {([
              { id: 'all', label: 'Semua' },
              { id: 'visible', label: 'Publik' },
              { id: 'hidden', label: 'Tersembunyi' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`admin-pill ${filter === f.id ? 'active' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="admin-card-title">{filtered.length} review</div>
        </div>

        {filtered.length === 0 ? (
          <div className="admin-empty">
            <p>Belum ada review ditemukan</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Pengunjung</th>
                  <th>Rating</th>
                  <th>Komentar</th>
                  <th>Status</th>
                  <th style={{ width: '190px', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #FF6B35, #FF8F5E)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '12px', color: 'white', flexShrink: 0 }}>
                          {item.visitor_name?.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: '600', color: '#0f172a' }}>{item.visitor_name}</span>
                      </div>
                    </td>
                    <td style={{ color: '#f59e0b', fontSize: '14px', whiteSpace: 'nowrap' }}>{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</td>
                    <td style={{ maxWidth: '280px' }}><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block', color: '#475569' }}>{item.comment || '-'}</span></td>
                    <td>
                      <span className={`admin-badge ${item.is_visible ? 'admin-badge-success' : 'admin-badge-warning'}`}>
                        {item.is_visible ? 'Public' : 'Hidden'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {confirmDeleteId === item.id ? (
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button type="button" onClick={() => void handleDelete(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                        </div>
                      ) : (
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button type="button" onClick={() => void handleToggle(item)} className="admin-btn admin-btn-ghost admin-btn-sm">
                            {item.is_visible ? 'Hide' : 'Show'}
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(item.id)} className="admin-btn admin-btn-danger admin-btn-sm">
                            Hapus
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {toast && (
        <div className={`admin-toast ${toast.type}`}>
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
