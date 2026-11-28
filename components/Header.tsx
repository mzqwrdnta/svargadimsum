'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import './Header.css';

interface HeaderProps {
  showFrozenNav?: boolean;
  frozenLabel?: string;
}

export default function Header({ showFrozenNav = true, frozenLabel = 'Frozen' }: HeaderProps) {
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const showNav = openPathname === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!showNav) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPathname(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNav]);

  const closeNav = () => setOpenPathname(null);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Menu', path: '/menu' },
    ...(showFrozenNav ? [{ name: frozenLabel || 'Frozen', path: '/frozen' }] : []),
    { name: 'Outlet', path: '/outlet' },
    { name: 'Testimoni', path: '/testimoni' },
    { name: 'Kontak', path: '/kontak' },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    const isAnchor = path.includes('#');
    if (isAnchor && pathname === '/') {
      const targetId = path.split('#')[1];
      const element = document.getElementById(targetId);
      if (element) {
        e.preventDefault();
        const top = element.getBoundingClientRect().top + window.pageYOffset - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }
    closeNav();
  };

  return (
    <>
      <header className={`original-style-header ${scrolled ? 'scrolled' : ''}`}>
        <Link href="/" className="logo-text" onClick={closeNav}>
          SVARGA<span>DIMSUM</span>
        </Link>

        <nav className="nav-desktop" aria-label="Navigasi utama">
          <ul>
            {navLinks.map((link) => (
              <li key={link.path}>
                <Link
                  href={link.path}
                  className={pathname === link.path ? 'active' : ''}
                  onClick={(e) => handleLinkClick(e, link.path)}
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className={`toggle-btn ${showNav ? 'active' : ''}`}
          onClick={() => setOpenPathname((prev) => (prev === pathname ? null : pathname))}
          aria-label={showNav ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={showNav}
          aria-controls="mobile-nav-drawer"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </header>

      <div
        className={`nav-mobile-backdrop ${showNav ? 'show' : ''}`}
        onClick={closeNav}
        aria-hidden="true"
      />

      <nav
        id="mobile-nav-drawer"
        className={`nav-mobile ${showNav ? 'show' : ''}`}
        aria-label="Navigasi mobile"
        aria-hidden={!showNav}
      >
        <ul>
          {navLinks.map((link) => (
            <li key={link.path}>
              <Link
                href={link.path}
                className={pathname === link.path ? 'active' : ''}
                tabIndex={showNav ? 0 : -1}
                onClick={(e) => handleLinkClick(e, link.path)}
              >
                <span>{link.name}</span>
                {link.path === '/frozen' && (
                  <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '999px', background: '#e0f2fe', color: '#0369a1' }}>
                    Info
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
