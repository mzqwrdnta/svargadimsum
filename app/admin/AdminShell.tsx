'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { section: 'Main', href: '/admin', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { section: 'Content', href: '/admin/menu', label: 'Menu & Kategori', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
  { section: 'Content', href: '/admin/frozen', label: 'Frozen Page', icon: 'M12 2v20M4.93 4.93l14.14 14.14M2 12h20M19.07 4.93L4.93 19.07' },
  { section: 'Content', href: '/admin/outlets', label: 'Outlets', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z' },
  { section: 'Content', href: '/admin/hero', label: 'Hero Slides', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { section: 'Content', href: '/admin/reviews', label: 'Reviews', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
  { section: 'System', href: '/admin/settings', label: 'Site Settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
  { section: 'System', href: '/admin/analytics', label: 'Analytics', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { section: 'System', href: '/admin/game', label: 'Memory Game', icon: 'M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
];

export default function AdminShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  const sections = ['Main', 'Content', 'System'] as const;

  return (
    <div className="admin-shell">
      <style suppressHydrationWarning>{`
        .admin-shell {
          display: flex;
          min-height: 100dvh;
          background: #f1f5f9;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .admin-sidebar {
          width: 256px;
          background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
          color: white;
          display: flex;
          flex-direction: column;
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          z-index: 60;
          overflow-y: auto;
          transition: transform 0.25s ease;
        }
        .admin-sidebar-backdrop {
          display: none;
        }
        .admin-brand {
          padding: 20px 18px;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .admin-brand-icon {
          width: 38px;
          height: 38px;
          background: linear-gradient(135deg, #FF6B35, #FF8F5E);
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 17px;
          color: white;
          flex-shrink: 0;
        }
        .admin-brand-text {
          font-size: 15px;
          font-weight: 700;
          letter-spacing: -0.3px;
        }
        .admin-brand-sub {
          font-size: 11px;
          color: rgba(255,255,255,0.45);
          margin-top: 2px;
        }
        .admin-nav {
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
        }
        .admin-nav-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.2px;
          color: rgba(255,255,255,0.35);
          padding: 14px 12px 6px;
        }
        .admin-nav-item {
          padding: 10px 12px;
          color: rgba(255,255,255,0.65);
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 11px;
          border-radius: 9px;
          transition: all 0.15s ease;
          font-size: 13.5px;
          font-weight: 500;
        }
        .admin-nav-item:hover {
          background: rgba(255,255,255,0.07);
          color: rgba(255,255,255,0.95);
        }
        .admin-nav-item.active {
          background: rgba(255,107,53,0.18);
          color: #FF8F5E;
          font-weight: 600;
        }
        .admin-nav-item svg {
          width: 19px;
          height: 19px;
          flex-shrink: 0;
          stroke: currentColor;
          fill: none;
          stroke-width: 1.7;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .admin-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          margin-left: 256px;
          min-height: 100vh;
          min-width: 0;
        }
        .admin-header {
          height: 62px;
          background: white;
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
          position: sticky;
          top: 0;
          z-index: 40;
          gap: 12px;
        }
        .admin-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .admin-mobile-toggle {
          display: none;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          background: white;
          color: #0f172a;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .admin-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .admin-site-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          color: #475569;
          text-decoration: none;
          font-size: 12.5px;
          font-weight: 600;
          transition: all 0.15s;
        }
        .admin-site-link:hover {
          background: #fff7ed;
          border-color: #fed7aa;
          color: #ea580c;
        }
        .admin-user-info {
          display: flex;
          align-items: center;
          gap: 9px;
        }
        .admin-user-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, #FF6B35, #FF8F5E);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 12px;
          color: white;
        }
        .admin-user-name {
          font-size: 13px;
          font-weight: 600;
          color: #1f2937;
        }
        .admin-user-role {
          font-size: 11px;
          color: #9ca3af;
        }
        .logout-btn {
          background: none;
          border: 1px solid #e2e8f0;
          color: #64748b;
          cursor: pointer;
          font-weight: 600;
          font-size: 12.5px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 8px;
          transition: all 0.15s ease;
        }
        .logout-btn:hover {
          background: #fef2f2;
          border-color: #fecaca;
          color: #dc2626;
        }
        .admin-content {
          padding: 28px;
          flex: 1;
        }
        @media (max-width: 860px) {
          .admin-sidebar {
            transform: translateX(-100%);
          }
          .admin-sidebar.open {
            transform: translateX(0);
          }
          .admin-sidebar-backdrop.open {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.45);
            z-index: 55;
          }
          .admin-mobile-toggle {
            display: inline-flex;
          }
          .admin-main {
            margin-left: 0;
          }
          .admin-header {
            padding: 0 16px;
          }
          .admin-content {
            padding: 16px;
          }
          .admin-user-meta {
            display: none;
          }
        }
      `}</style>

      <div
        className={`admin-sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`admin-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-icon">S</div>
          <div>
            <div className="admin-brand-text">Svarga Admin</div>
            <div className="admin-brand-sub">Management Panel</div>
          </div>
        </div>
        <nav className="admin-nav">
          {sections.map((sec) => (
            <React.Fragment key={sec}>
              <div className="admin-nav-label">{sec}</div>
              {NAV_ITEMS.filter((item) => item.section === sec).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`admin-nav-item ${isActive(item.href) ? 'active' : ''}`}
                >
                  <svg viewBox="0 0 24 24"><path d={item.icon} /></svg>
                  <span>{item.label}</span>
                </Link>
              ))}
            </React.Fragment>
          ))}
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <Link href="/" target="_blank" rel="noopener noreferrer" className="admin-site-link">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              Lihat Web
            </Link>
          </div>
          <div className="admin-header-right">
            <div className="admin-user-info">
              <div className="admin-user-avatar">
                {userEmail.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="admin-user-meta">
                <div className="admin-user-name">{userEmail.split('@')[0] || 'Admin'}</div>
                <div className="admin-user-role">Administrator</div>
              </div>
            </div>
            <form action="/api/admin/auth/logout" method="POST">
              <button type="submit" className="logout-btn">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Logout
              </button>
            </form>
          </div>
        </header>
        <main className="admin-content">
          {children}
        </main>
      </div>
    </div>
  );
}
