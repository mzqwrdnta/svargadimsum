import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import { adminStyles } from './styles';

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [
    { count: menuCount },
    { count: outletCount },
    { count: reviewCount },
    { count: totalViewsCount },
    { data: recentReviews },
    { data: recentViews },
  ] = await Promise.all([
    supabase.from('menu_items').select('*', { count: 'exact', head: true }),
    supabase.from('outlets').select('*', { count: 'exact', head: true }),
    supabase.from('reviews').select('*', { count: 'exact', head: true }),
    supabase.from('page_views').select('*', { count: 'exact', head: true }),
    supabase.from('reviews').select('id, visitor_name, rating, comment, is_visible, created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('page_views').select('id, visitor_id, page_path, device_type, created_at').order('created_at', { ascending: false }).limit(20),
  ]);

  const quickActions = [
    { href: '/admin/menu', label: 'Kelola Menu & Kategori', desc: 'Atur urutan menu & tambah kategori' },
    { href: '/admin/frozen', label: 'Frozen Page', desc: 'Atur halaman Coming Soon & menu Frozen' },
    { href: '/admin/game', label: 'Memory Game', desc: 'Pengaturan game, voucher & pemenang' },
    { href: '/admin/outlets', label: 'Outlets', desc: 'Cabang, alamat & WhatsApp toko' },
    { href: '/admin/settings', label: 'Site Settings', desc: 'Promo popup, kontak & sosial link' },
  ];

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Dashboard</h1>
            <p className="admin-page-subtitle">Ringkasan website &amp; akses cepat manajemen Svarga Dimsum</p>
          </div>
        </div>

        <div className="admin-stat-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ background: 'rgba(255,107,53,0.1)' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
            </div>
            <div>
              <div className="admin-stat-value">{menuCount || 0}</div>
              <div className="admin-stat-label">Menu Items</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ background: 'rgba(59,130,246,0.1)' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </div>
            <div>
              <div className="admin-stat-value">{outletCount || 0}</div>
              <div className="admin-stat-label">Outlets</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
            </div>
            <div>
              <div className="admin-stat-value">{reviewCount || 0}</div>
              <div className="admin-stat-label">Total Reviews</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ background: 'rgba(168,85,247,0.1)' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            </div>
            <div>
              <div className="admin-stat-value">{totalViewsCount || 0}</div>
              <div className="admin-stat-label">Total Page Views</div>
            </div>
          </div>
        </div>

        <div className="admin-stat-grid" style={{ marginBottom: '24px' }}>
          {quickActions.map((qa) => (
            <Link
              key={qa.href}
              href={qa.href}
              className="admin-card"
              style={{ padding: '16px 18px', textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '4px' }}
            >
              <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>{qa.label} →</span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>{qa.desc}</span>
            </Link>
          ))}
        </div>

        <div className="admin-grid-2">
          <div className="admin-card">
            <div className="admin-card-header">
              <div className="admin-card-title">Recent Reviews</div>
              <Link href="/admin/reviews" className="admin-btn admin-btn-ghost admin-btn-sm">Lihat Semua</Link>
            </div>
            <div>
              {(!recentReviews || recentReviews.length === 0) ? (
                <div className="admin-empty" style={{ padding: '32px' }}>Belum ada review</div>
              ) : (
                recentReviews.map((review) => (
                  <div key={review.id} style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600', fontSize: '13px', color: '#64748b', flexShrink: 0 }}>
                      {review.visitor_name?.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '600', fontSize: '13px', color: '#0f172a' }}>{review.visitor_name}</span>
                        <span style={{ color: '#f59e0b', fontSize: '12px' }}>{'★'.repeat(review.rating)}</span>
                        <span className={`admin-badge ${review.is_visible ? 'admin-badge-success' : 'admin-badge-warning'}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {review.is_visible ? 'Public' : 'Hidden'}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{review.comment}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <div className="admin-card-title">Recent Page Views</div>
              <Link href="/admin/analytics" className="admin-btn admin-btn-ghost admin-btn-sm">Analytics</Link>
            </div>
            <div>
              {(!recentViews || recentViews.length === 0) ? (
                <div className="admin-empty" style={{ padding: '32px' }}>Belum ada data</div>
              ) : (
                recentViews.slice(0, 8).map((view) => (
                  <div key={view.id} style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span style={{ fontSize: '12px', padding: '3px 8px', borderRadius: '4px', background: '#f1f5f9', color: '#64748b', textTransform: 'capitalize' }}>{view.device_type || 'unknown'}</span>
                      <span style={{ fontSize: '13px', color: '#334155', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{view.page_path}</span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                      {new Date(view.created_at).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
