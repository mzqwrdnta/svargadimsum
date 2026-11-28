'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { addToCart } from '@/lib/cart';
import { MenuItem, displayName, formatRupiah, isRemoteUrl, safeImageSrc } from '@/lib/order';
import { showNotification } from '@/lib/notify';

const FALLBACK_MENU_IMAGE = '/img/DimsumMentai.jpeg';

interface MenuSectionClientProps {
  isDashboard?: boolean;
  menuItems?: MenuItem[];
  categories?: string[];
}

export default function MenuSectionClient({
  isDashboard = false,
  menuItems = [],
  categories: configuredCategories = [],
}: MenuSectionClientProps) {
  const [activeCategory, setActiveCategory] = useState('Semua');

  useEffect(() => {
    const nodes = document.querySelectorAll('.menu-reveal');
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [menuItems, activeCategory]);

  const handleAddToCart = (item: MenuItem) => {
    const name = displayName(item) || item.name;
    addToCart({ id: item.id, name, price: item.price, image: item.image || '' });
    showNotification(`${name} ditambahkan ke keranjang`, 'success');
  };

  const availableItems = menuItems.filter((item) => item.is_available !== false);

  const filteredItems = availableItems.filter((item) => {
    if (isDashboard) return item.is_best_seller;
    if (activeCategory === 'Semua') return true;
    return item.category === activeCategory;
  });

  const itemCategories = new Set(availableItems.map((i) => i.category).filter(Boolean) as string[]);
  const orderedCats = configuredCategories.length > 0
    ? configuredCategories.filter((c) => itemCategories.has(c))
    : Array.from(itemCategories);
  for (const cat of itemCategories) {
    if (!orderedCats.includes(cat)) orderedCats.push(cat);
  }
  const categories = ['Semua', ...orderedCats];

  return (
    <section className="menu-modern-section" id="menu" style={{ paddingTop: isDashboard ? '4rem' : '8rem' }}>
      <style>{`
        .menu-modern-section {
          padding-bottom: 6rem;
          background: #fafafa;
        }
        .menu-header-modern {
          text-align: center;
          margin-bottom: 3rem;
        }
        .menu-header-modern h2 {
          font-size: clamp(2rem, 8vw, 3rem);
          color: #2B1717;
          margin-bottom: 1rem;
          font-weight: 800;
          letter-spacing: -1px;
        }
        .menu-header-modern p {
          color: #666;
          font-size: 1.1rem;
          padding: 0 10%;
        }
        .cat-pill {
          padding: 8px 20px;
          border-radius: 30px;
          border: 1px solid #e0e0e0;
          background: white;
          color: #555;
          cursor: pointer;
          font-weight: 600;
          transition: all 0.25s;
          font-size: 0.9rem;
          white-space: nowrap;
        }
        .cat-pill.active {
          background: #2B1717;
          color: white;
          border-color: #2B1717;
        }
        .menu-grid-modern {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 1rem;
        }
        .menu-card-modern {
          background: white;
          border-radius: 20px;
          overflow: hidden;
          transition: transform 0.35s, box-shadow 0.35s;
          box-shadow: 0 10px 30px rgba(0,0,0,0.04);
          position: relative;
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        .menu-card-modern:hover {
          transform: translateY(-6px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.08);
        }
        .menu-img-wrapper {
          position: relative;
          display: block;
          width: 100%;
          height: 200px;
          overflow: hidden;
          background: #f4f4f4;
        }
        .menu-img-modern {
          object-fit: cover;
          transition: transform 0.5s ease;
        }
        .menu-card-modern:hover .menu-img-modern {
          transform: scale(1.06);
        }
        .bestseller-badge {
          position: absolute;
          top: 15px;
          left: 15px;
          background: #FF6B35;
          color: white;
          padding: 5px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 700;
          z-index: 2;
          box-shadow: 0 4px 10px rgba(255, 107, 53, 0.3);
        }
        .menu-content-modern {
          padding: 1.2rem;
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .menu-title-modern {
          font-size: 1.2rem;
          font-weight: 700;
          color: #2B1717;
          margin-bottom: 0.4rem;
        }
        .menu-desc-modern {
          color: #777;
          font-size: 0.9rem;
          line-height: 1.5;
          margin-bottom: 1.2rem;
          flex: 1;
        }
        .menu-bottom-modern {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.2rem;
        }
        .menu-price-modern {
          font-size: 1.2rem;
          font-weight: 800;
          color: #FF6B35;
        }
        .menu-actions-modern {
          display: flex;
          gap: 8px;
        }
        .btn-modern {
          flex: 1;
          padding: 10px;
          border-radius: 12px;
          font-weight: 600;
          cursor: pointer;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.2s;
          font-size: 0.95rem;
        }
        .btn-buy-modern { background: #2B1717; color: white; text-decoration: none; }
        .btn-buy-modern:hover { background: #1a0e0e; }
        .btn-cart-modern { background: #FFF5F0; color: #FF6B35; }
        .btn-cart-modern:hover { background: #FFE1D1; }
        .menu-reveal {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.5s cubic-bezier(0.165, 0.84, 0.44, 1), transform 0.5s cubic-bezier(0.165, 0.84, 0.44, 1);
        }
        .menu-reveal.revealed { opacity: 1; transform: translateY(0); }
        .menu-viewall-btn {
          display: inline-block;
          padding: 14px 35px;
          background: white;
          color: #2B1717;
          border: 2px solid #2B1717;
          text-decoration: none;
          border-radius: 30px;
          font-weight: bold;
          font-size: 1.05rem;
          transition: all 0.25s;
        }
        .menu-viewall-btn:hover {
          background: #2B1717;
          color: white;
        }
      `}</style>

      <div className="menu-header-modern">
        <h2>{isDashboard ? 'Best Sellers' : 'Eksplor Menu Kami'}</h2>
        <p>Pilihan premium dengan rasa otentik</p>
      </div>

      {!isDashboard && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '3rem', flexWrap: 'wrap', padding: '0 1rem' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-pill ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="menu-grid-modern">
        {filteredItems.map((item, idx) => {
          const imgSrc = safeImageSrc(item.image, FALLBACK_MENU_IMAGE);
          return (
            <div className="menu-card-modern menu-reveal" key={item.id} style={{ transitionDelay: `${(idx % 4) * 0.08}s` }}>
              {item.is_best_seller && <div className="bestseller-badge">🔥 Best Seller</div>}
              <Link href={`/menu/${item.id}`} className="menu-img-wrapper" aria-label={`Lihat detail ${item.name}`}>
                <Image
                  src={imgSrc}
                  alt={item.name}
                  fill
                  sizes="(max-width: 640px) 90vw, 280px"
                  className="menu-img-modern"
                  unoptimized={isRemoteUrl(imgSrc)}
                />
              </Link>
              <div className="menu-content-modern">
                <h3 className="menu-title-modern">
                  <Link href={`/menu/${item.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {item.name}
                  </Link>
                </h3>
                <p className="menu-desc-modern">{item.description}</p>

                <div className="menu-bottom-modern">
                  <span className="menu-price-modern">{formatRupiah(item.price)}</span>
                </div>
                <div className="menu-actions-modern">
                  <Link href={`/menu/${item.id}`} className="btn-modern btn-buy-modern">
                    Beli
                  </Link>
                  <button type="button" className="btn-modern btn-cart-modern" onClick={() => handleAddToCart(item)}>
                    <i className="fas fa-plus" aria-hidden="true"></i> Cart
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isDashboard && (
        <div style={{ textAlign: 'center', marginTop: '4rem' }}>
          <Link href="/menu" className="menu-viewall-btn">
            Lihat Semua Menu
          </Link>
        </div>
      )}
    </section>
  );
}
