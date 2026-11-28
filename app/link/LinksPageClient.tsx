'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  addToCart,
  getCartCount,
  getCartSubtotal,
  requestCartOpen,
  requestCheckout,
} from '@/lib/cart';
import { MenuItem, displayName, formatRupiah, isRemoteUrl, safeImageSrc } from '@/lib/order';
import { showNotification } from '@/lib/notify';
import { useCart } from '@/components/useCart';
import './link.css';

const FALLBACK_IMAGE = '/img/DimsumMentai.jpeg';

export interface SocialLink {
  name: string;
  icon: string;
  url: string;
  color: string;
}

interface LinksPageClientProps {
  socialLinks: SocialLink[];
  menuItems: MenuItem[];
  categories?: string[];
}

function toCartEntry(item: MenuItem) {
  return {
    id: item.id,
    name: displayName(item),
    price: item.price,
    image: item.image || '',
  };
}

export default function LinksPageClient({
  socialLinks,
  menuItems,
  categories: orderedCategories,
}: LinksPageClientProps) {
  const [activeTab, setActiveTab] = useState<'menu' | 'links'>('menu');
  const [category, setCategory] = useState('Semua');
  const [addedId, setAddedId] = useState<string | null>(null);
  const cart = useCart();

  const catsRef = useRef<HTMLDivElement>(null);
  const menuGridRef = useRef<HTMLUListElement>(null);

  const availableItems = menuItems.filter((item) => item.is_available !== false);
  const categories = orderedCategories?.length
    ? ['Semua', ...orderedCategories.filter((c) => availableItems.some((item) => item.category === c))]
    : [
        'Semua',
        ...new Set(availableItems.map((item) => item.category).filter(Boolean) as string[]),
      ];
  const filteredMenu =
    category === 'Semua'
      ? availableItems
      : availableItems.filter((item) => item.category === category);

  const cartCount = getCartCount(cart);
  const cartTotal = getCartSubtotal(cart);
  const showDock = activeTab === 'menu' || cartCount > 0;

  useEffect(() => {
    if (activeTab !== 'menu') return;
    const grid = menuGridRef.current;
    if (!grid || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>('.lnk-item'));
    const pending: HTMLElement[] = [];

    for (const card of cards) {
      card.removeAttribute('data-scroll-reveal');
      if (card.getBoundingClientRect().top > window.innerHeight * 0.96) {
        card.setAttribute('data-scroll-reveal', 'pending');
        pending.push(card);
      }
    }

    if (pending.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-scroll-reveal', 'visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px 40px 0px' },
    );

    for (const card of pending) observer.observe(card);
    return () => observer.disconnect();
  }, [activeTab, category, filteredMenu.length]);

  const handleCategoryClick = (cat: string, buttonEl: HTMLButtonElement) => {
    setCategory(cat);
    buttonEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    const catsTop = catsRef.current?.getBoundingClientRect().top ?? 0;
    if (catsTop < 14) {
      const targetY = Math.max(0, window.scrollY + catsTop - 16);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const quickAdd = (item: MenuItem) => {
    addToCart(toCartEntry(item));
    setAddedId(item.id);
    window.setTimeout(() => setAddedId((current) => (current === item.id ? null : current)), 1200);
    showNotification(`${displayName(item)} masuk keranjang`, 'success');
  };

  const startCheckout = () => {
    if (cartCount === 0) {
      showNotification('Keranjang masih kosong', 'error');
      return;
    }
    requestCheckout();
  };

  return (
    <div className={`lnk ${showDock ? 'has-dock' : ''}`}>
      <div
        className={`lnk-cartbar ${showDock ? 'is-visible' : ''} ${addedId ? 'is-bumped' : ''}`}
        aria-hidden={!showDock}
      >
        <div className="lnk-cartbar-inner">
          <button
            type="button"
            className="lnk-cartview"
            onClick={requestCartOpen}
            aria-label="Lihat dan ubah isi keranjang"
            tabIndex={showDock ? 0 : -1}
          >
            <i className="fas fa-shopping-bag" aria-hidden="true"></i>
            <span className={`lnk-cartview-badge ${cartCount === 0 ? 'is-empty' : ''}`}>
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            className={`lnk-cartbtn ${cartCount === 0 ? 'is-empty' : ''}`}
            onClick={startCheckout}
            tabIndex={showDock ? 0 : -1}
          >
            <span className="lnk-cartbtn-meta">
              <span className="lnk-cartbtn-count">
                {cartCount > 0 ? `${cartCount} item di keranjang` : 'Keranjang masih kosong'}
              </span>
              <span className="lnk-cartbtn-total">
                {cartCount > 0 ? formatRupiah(cartTotal) : 'Pilih menu di bawah'}
              </span>
            </span>
            <span className="lnk-cartbtn-go">
              Pesan <i className="fas fa-arrow-right" aria-hidden="true"></i>
            </span>
          </button>
        </div>
      </div>

      <div className="lnk-inner">
        <header className="lnk-brand">
          <div className="lnk-avatar">
            <Image src="/logo-loading.svg" alt="Svarga Dimsum" width={78} height={78} preload />
          </div>
          <h1 className="lnk-name">Svarga Dimsum</h1>
          <p className="lnk-bio">
            Dimsum premium dengan cita rasa autentik. Pilih menu, masukkan keranjang, lalu kirim pesanan langsung ke WhatsApp kami.
          </p>
        </header>

        <div className={`lnk-tabs ${activeTab === 'links' ? 'is-links' : ''}`} role="tablist" aria-label="Navigasi /link">
          <span className="lnk-tabs-slider" aria-hidden="true" />
          <button
            type="button"
            role="tab"
            className="lnk-tab"
            aria-selected={activeTab === 'menu'}
            onClick={() => setActiveTab('menu')}
          >
            <i className="fas fa-utensils" aria-hidden="true"></i> Menu
          </button>
          <button
            type="button"
            role="tab"
            className="lnk-tab"
            aria-selected={activeTab === 'links'}
            onClick={() => setActiveTab('links')}
          >
            <i className="fas fa-link" aria-hidden="true"></i> Links
          </button>
        </div>

        <div key={activeTab} className="lnk-panel">
          {activeTab === 'menu' ? (
            <>
              <div ref={catsRef} className="lnk-cats" role="group" aria-label="Filter kategori">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className="lnk-cat"
                    aria-pressed={category === cat}
                    onClick={(e) => handleCategoryClick(cat, e.currentTarget)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredMenu.length === 0 ? (
                <p className="lnk-empty">Belum ada menu tersedia saat ini.</p>
              ) : (
                <ul key={category} ref={menuGridRef} className="lnk-menu">
                  {filteredMenu.map((item, idx) => {
                    const name = displayName(item);
                    const justAdded = addedId === item.id;
                    const imgSrc = safeImageSrc(item.image, FALLBACK_IMAGE);

                    return (
                      <li
                        key={item.id}
                        className="lnk-item"
                        style={{ '--i': idx } as React.CSSProperties}
                      >
                        <Link href={`/menu/${item.id}`} className="lnk-item-media" aria-label={`Lihat detail ${name}`}>
                          <Image
                            src={imgSrc}
                            alt={name}
                            fill
                            sizes="(max-width: 640px) 46vw, 280px"
                            unoptimized={isRemoteUrl(imgSrc)}
                          />
                          {item.is_best_seller && (
                            <span className="lnk-item-badge">
                              <i className="fas fa-fire" aria-hidden="true"></i> Terlaris
                            </span>
                          )}
                        </Link>

                        <div className="lnk-item-body">
                          <Link href={`/menu/${item.id}`} className="lnk-item-name">
                            {name}
                          </Link>

                          {item.description && <p className="lnk-item-desc">{item.description}</p>}

                          <div className="lnk-item-foot">
                            <span className="lnk-item-price">{formatRupiah(item.price)}</span>
                            <button
                              type="button"
                              className={`lnk-add ${justAdded ? 'is-added' : ''}`}
                              onClick={() => quickAdd(item)}
                              aria-label={`Tambah ${name} ke keranjang`}
                            >
                              <i
                                className={`fas ${justAdded ? 'fa-check' : 'fa-plus'}`}
                                aria-hidden="true"
                              ></i>
                              {justAdded ? 'Ditambahkan' : 'Tambah'}
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : (
            <ul className="lnk-links">
              {socialLinks.map((link) => {
                const isExternal = /^https?:\/\//i.test(link.url);
                return (
                  <li key={link.name}>
                    <a
                      className="lnk-link"
                      href={link.url}
                      style={{ '--hover-color': link.color } as React.CSSProperties}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                    >
                      <span className="lnk-link-icon">
                        <i className={`fas ${link.icon}`} aria-hidden="true"></i>
                      </span>
                      <span className="lnk-link-name">{link.name}</span>
                      <i className="fas fa-chevron-right lnk-link-arrow" aria-hidden="true"></i>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="lnk-foot">Svarga Dimsum &copy; {new Date().getFullYear()}</p>
      </div>
    </div>
  );
}
