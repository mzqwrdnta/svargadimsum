'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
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
import type { SocialLink } from '@/lib/site-settings';
import { useCart } from '@/components/useCart';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronRightIcon,
  FlameIcon,
  LinkChainIcon,
  PlusIcon,
  ShoppingBagIcon,
  SocialPlatformIcon,
  UtensilsIcon,
} from './LinkIcons';
import './link.css';

const FALLBACK_IMAGE = '/img/DimsumMentai.jpeg';
const MENU_BATCH_SIZE = 8;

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

function markMediaLoaded(img: HTMLImageElement | null) {
  img?.parentElement?.setAttribute('data-loaded', '1');
}

export default function LinksPageClient({
  socialLinks,
  menuItems,
  categories: orderedCategories,
}: LinksPageClientProps) {
  const [activeTab, setActiveTab] = useState<'menu' | 'links'>('menu');
  const [category, setCategory] = useState('Semua');
  const [visibleCount, setVisibleCount] = useState(MENU_BATCH_SIZE);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [expandedLink, setExpandedLink] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const cart = useCart();

  const catsRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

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

  const visibleMenu = filteredMenu.slice(0, visibleCount);
  const hasMoreMenu = visibleCount < filteredMenu.length;

  const cartCount = getCartCount(cart);
  const cartTotal = getCartSubtotal(cart);
  const showDock = activeTab === 'menu' || cartCount > 0;

  useEffect(() => {
    if (activeTab !== 'menu' || !hasMoreMenu) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    if (typeof IntersectionObserver === 'undefined') {
      const timer = window.setTimeout(() => setVisibleCount(filteredMenu.length), 0);
      return () => window.clearTimeout(timer);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startTransition(() => {
            setVisibleCount((prev) => Math.min(filteredMenu.length, prev + MENU_BATCH_SIZE));
          });
        }
      },
      { rootMargin: '260px 0px' },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeTab, hasMoreMenu, filteredMenu.length]);

  const handleCategoryClick = (cat: string, buttonEl: HTMLButtonElement) => {
    startTransition(() => {
      setCategory(cat);
      setVisibleCount(MENU_BATCH_SIZE);
    });
    buttonEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    const catsTop = catsRef.current?.getBoundingClientRect().top ?? 0;
    if (catsTop < 14) {
      const targetY = Math.max(0, window.scrollY + catsTop - 16);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const switchTab = (nextTab: 'menu' | 'links') => {
    if (nextTab === activeTab) return;
    startTransition(() => {
      setActiveTab(nextTab);
    });
  };

  const quickAdd = (item: MenuItem) => {
    addToCart(toCartEntry(item));
    setAddedId(item.id);
    window.setTimeout(() => setAddedId((current) => (current === item.id ? null : current)), 1100);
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
            <ShoppingBagIcon />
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
              Pesan <ArrowRightIcon />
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
            onClick={() => switchTab('menu')}
          >
            <UtensilsIcon /> Menu
          </button>
          <button
            type="button"
            role="tab"
            className="lnk-tab"
            aria-selected={activeTab === 'links'}
            onClick={() => switchTab('links')}
          >
            <LinkChainIcon /> Links
          </button>
        </div>

        <div key={activeTab} className={`lnk-panel ${isPending ? 'is-pending' : ''}`}>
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
                <>
                  <ul key={category} className="lnk-menu">
                    {visibleMenu.map((item, idx) => {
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
                              ref={(el) => {
                                if (el?.complete && el.naturalWidth > 0) markMediaLoaded(el);
                              }}
                              src={imgSrc}
                              alt={name}
                              fill
                              sizes="(max-width: 640px) 46vw, 280px"
                              loading={idx < 4 ? 'eager' : 'lazy'}
                              decoding="async"
                              fetchPriority={idx < 2 ? 'high' : 'auto'}
                              unoptimized={isRemoteUrl(imgSrc)}
                              onLoad={(e) => markMediaLoaded(e.currentTarget)}
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.fb) {
                                  img.dataset.fb = '1';
                                  img.src = FALLBACK_IMAGE;
                                }
                                markMediaLoaded(img);
                              }}
                            />
                            {item.is_best_seller && (
                              <span className="lnk-item-badge">
                                <FlameIcon /> Terlaris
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
                                {justAdded ? <CheckIcon /> : <PlusIcon />}
                                {justAdded ? 'Ditambahkan' : 'Tambah'}
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {hasMoreMenu && (
                    <div ref={sentinelRef} className="lnk-sentinel" aria-hidden="true">
                      <div className="lnk-menu">
                        {[0, 1].map((n) => (
                          <div key={n} className="lnk-skel-card">
                            <div className="lnk-skel lnk-skel-thumb" />
                            <div className="lnk-skel lnk-skel-line" />
                            <div className="lnk-skel lnk-skel-line is-sm" />
                            <div className="lnk-skel lnk-skel-price" />
                            <div className="lnk-skel lnk-skel-btn" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <ul className="lnk-links">
              {socialLinks.map((link, index) => {
                const isExternal = /^https?:\/\//i.test(link.url);
                const destinations = link.destinations?.filter((destination) => destination.name && destination.url) ?? [];
                const isExpanded = expandedLink === index;
                return (
                  <li
                    key={`${link.name}-${index}`}
                    className={`lnk-link-item ${isExpanded ? 'is-expanded' : ''}`}
                    style={{ '--hover-color': link.color } as React.CSSProperties}
                  >
                    {destinations.length > 0 ? (
                      <button
                        type="button"
                        className="lnk-link"
                        aria-expanded={isExpanded}
                        aria-controls={`lnk-link-options-${index}`}
                        onClick={() => setExpandedLink(isExpanded ? null : index)}
                      >
                        <span className="lnk-link-icon">
                          <SocialPlatformIcon icon={link.icon} />
                        </span>
                        <span className="lnk-link-copy">
                          <span className="lnk-link-name">{link.name}</span>
                          <span className="lnk-link-hint">{destinations.length} pilihan tujuan</span>
                        </span>
                        <span className="lnk-link-arrow">
                          <ChevronRightIcon />
                        </span>
                      </button>
                    ) : (
                      <a
                        className="lnk-link"
                        href={link.url}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                      >
                        <span className="lnk-link-icon">
                          <SocialPlatformIcon icon={link.icon} />
                        </span>
                        <span className="lnk-link-name">{link.name}</span>
                        <span className="lnk-link-arrow">
                          <ChevronRightIcon />
                        </span>
                      </a>
                    )}
                    {destinations.length > 0 && (
                      <div
                        id={`lnk-link-options-${index}`}
                        className="lnk-link-options"
                        aria-hidden={!isExpanded}
                      >
                        <div className="lnk-link-options-inner">
                          {destinations.map((destination, destinationIndex) => {
                            const destinationIsExternal = /^https?:\/\//i.test(destination.url);
                            return (
                              <a
                                key={`${destination.name}-${destinationIndex}`}
                                className="lnk-link-destination"
                                href={destination.url}
                                target={destinationIsExternal ? '_blank' : undefined}
                                rel={destinationIsExternal ? 'noopener noreferrer' : undefined}
                                tabIndex={isExpanded ? 0 : -1}
                                style={{ '--i': destinationIndex } as React.CSSProperties}
                              >
                                <span className="lnk-link-destination-dot" />
                                <span>{destination.name}</span>
                                <ArrowRightIcon />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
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
