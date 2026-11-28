'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  addToCart,
  getCartCount,
  requestCartOpen,
  requestCheckout,
} from '@/lib/cart';
import {
  MenuItem,
  Outlet,
  displayName,
  formatRupiah,
  isRemoteUrl,
  ratingFromStars,
  safeImageSrc,
} from '@/lib/order';
import { showNotification } from '@/lib/notify';
import { useCart } from '@/components/useCart';

const FALLBACK_IMAGE = '/img/DimsumMentai.jpeg';
const MAX_QTY = 50;

interface MenuDetailClientProps {
  item: MenuItem;
  related: MenuItem[];
  outlets: Outlet[];
}

export default function MenuDetailClient({ item, related, outlets }: MenuDetailClientProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const cart = useCart();
  const router = useRouter();

  const name = displayName(item) || item.name;
  const rating = ratingFromStars(item);
  const cartCount = getCartCount(cart);

  const description = item.description || '';
  const visibleDescription = useMemo(() => {
    if (showAll || description.length <= 240) return description;
    return `${description.slice(0, 240).trimEnd()}…`;
  }, [description, showAll]);

  const toCartEntry = () => ({
    id: item.id,
    name,
    price: item.price,
    image: item.image || '',
  });

  const handleAddToCart = () => {
    addToCart(toCartEntry(), quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
    showNotification(`${quantity}x ${name} masuk keranjang`, 'success');
  };

  // "Pesan Sekarang" membuka checkout untuk item ini saja dengan jumlah yang dipilih.
  // Keranjang yang sudah ada tidak ikut terkirim dan tidak dihapus, jadi user masih
  // bisa menyelesaikan pesanan keranjangnya nanti.
  const handleBuyNow = () => {
    requestCheckout({ item: toCartEntry(), quantity });
  };

  // Tombol back: kembali ke halaman sebelumnya (umumnya /link). Kalau tidak ada
  // history — mis. halaman dibuka langsung dari bookmark — arahkan ke /link.
  const handleBack = () => {
    if (window.history.length > 1) router.back();
    else router.push('/link');
  };

  return (
    <div className="dt">
      <style>{`
        .original-style-header,
        .modern-footer,
        .modern-preloader,
        .promo-overlay,
        .floating-toggles-container {
          display: none !important;
        }

        .dt {
          --brand: #FF6B35;
          --brand-dark: #e85a25;
          --card: rgba(255, 255, 255, 0.055);
          --card-hover: rgba(255, 255, 255, 0.1);
          --stroke: rgba(255, 255, 255, 0.09);
          --muted: rgba(255, 255, 255, 0.58);

          min-height: 100dvh;
          background:
            radial-gradient(1100px 620px at 50% -12%, rgba(255, 107, 53, 0.3), transparent 62%),
            linear-gradient(168deg, #2b1717 0%, #1c1010 48%, #120a0a 100%);
          background-attachment: fixed;
          color: #fff;
          font-family: 'Inter', 'Poppins', system-ui, -apple-system, sans-serif;
          /* Ruang bawah disisakan untuk bar tombol fixed + notch home indicator. */
          padding:
            calc(env(safe-area-inset-top, 0px) + 18px)
            16px
            calc(env(safe-area-inset-bottom, 0px) + 88px);
          -webkit-tap-highlight-color: transparent;
        }

        .dt *, .dt *::before, .dt *::after { box-sizing: border-box; }
        .dt button { font-family: inherit; }

        .dt-inner {
          width: 100%;
          max-width: 560px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
        }

        /* ---------- Back bar ---------- */
        .dt-top {
          position: sticky;
          top: calc(env(safe-area-inset-top, 0px));
          z-index: 20;
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 -16px 14px;
          padding: 10px 16px;
          background: rgba(18, 10, 10, 0.82);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border-bottom: 1px solid var(--stroke);
        }
        .dt-back {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 38px;
          padding: 0 14px 0 10px;
          border: 1px solid var(--stroke);
          border-radius: 999px;
          background: var(--card);
          color: #fff;
          font-size: 0.83rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        .dt-back:hover { background: var(--card-hover); }
        .dt-top-title {
          flex: 1 1 auto;
          min-width: 0;
          font-size: 0.92rem;
          font-weight: 700;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* ---------- Media ---------- */
        .dt-media {
          position: relative;
          width: 100%;
          aspect-ratio: 1 / 1;
          margin-bottom: 14px;
          border-radius: 20px;
          overflow: hidden;
          background: var(--card);
        }
        .dt-media img { object-fit: cover; }
        .dt-badges {
          position: absolute;
          top: 12px;
          left: 12px;
          z-index: 2;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .dt-badge {
          padding: 5px 12px;
          border-radius: 999px;
          background: var(--brand);
          font-size: 0.68rem;
          font-weight: 800;
        }
        .dt-badge-cat {
          background: rgba(18, 10, 10, 0.78);
          backdrop-filter: blur(6px);
        }

        /* ---------- Panel ---------- */
        .dt-panel {
          background: var(--card);
          border: 1px solid var(--stroke);
          border-radius: 18px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .dt-name {
          margin: 0 0 4px;
          font-size: 1.2rem;
          font-weight: 800;
          line-height: 1.3;
          letter-spacing: -0.3px;
        }
        .dt-meta {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          font-size: 0.75rem;
          color: var(--muted);
        }
        .dt-rating {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          color: #fbbf24;
          font-weight: 700;
        }
        .dt-sold {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .dt-price {
          display: flex;
          align-items: baseline;
          gap: 6px;
          flex-wrap: wrap;
        }
        .dt-price-main {
          color: var(--brand);
          font-size: 1.45rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }
        .dt-price-unit { color: var(--muted); font-size: 0.8rem; font-weight: 600; }

        .dt-desc {
          margin: 0;
          color: var(--muted);
          font-size: 0.85rem;
          line-height: 1.7;
        }
        .dt-more {
          align-self: flex-start;
          margin-top: 6px;
          padding: 0;
          border: none;
          background: none;
          color: var(--brand);
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
        }

        .dt-qty {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 14px;
          border-radius: 14px;
          background: var(--card);
          border: 1px solid var(--stroke);
        }
        .dt-qty-label { font-size: 0.86rem; font-weight: 600; }
        .dt-stepper {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 3px;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.32);
        }
        .dt-stepper button {
          width: 32px;
          height: 32px;
          border: none;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.11);
          color: #fff;
          font-size: 0.78rem;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        .dt-stepper button:disabled { opacity: 0.32; cursor: default; }
        .dt-stepper span {
          min-width: 30px;
          text-align: center;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }

        .dt-total {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          padding-top: 12px;
          border-top: 1px dashed rgba(255, 255, 255, 0.14);
          font-size: 0.85rem;
          color: var(--muted);
        }
        .dt-total strong {
          color: #fff;
          font-size: 1.12rem;
          font-variant-numeric: tabular-nums;
        }

        /* ---------- Outlets ---------- */
        .dt-block { margin-top: 18px; }
        .dt-block-title {
          margin: 0 0 8px;
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--muted);
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .dt-outlet {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 11px 13px;
          margin-bottom: 8px;
          border-radius: 14px;
          background: var(--card);
          border: 1px solid var(--stroke);
          font-size: 0.8rem;
          color: var(--muted);
          line-height: 1.55;
        }
        .dt-outlet i { color: var(--brand); margin-top: 3px; flex: 0 0 auto; }
        .dt-outlet strong { display: block; color: #fff; font-size: 0.85rem; margin-bottom: 1px; }

        /* ---------- Related ---------- */
        .dt-related {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .dt-related-card {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 9px;
          border-radius: 14px;
          background: var(--card);
          border: 1px solid var(--stroke);
          text-decoration: none;
          color: #fff;
          transition: background 0.25s ease, border-color 0.25s ease;
        }
        @media (hover: hover) {
          .dt-related-card:hover { background: var(--card-hover); border-color: rgba(255, 255, 255, 0.16); }
        }
        .dt-related-media {
          position: relative;
          flex: 0 0 62px;
          width: 62px;
          height: 62px;
          border-radius: 11px;
          overflow: hidden;
          background: var(--card);
        }
        .dt-related-media img { object-fit: cover; }
        .dt-related-body { flex: 1 1 auto; min-width: 0; }
        .dt-related-name {
          margin: 0 0 3px;
          font-size: 0.85rem;
          font-weight: 700;
          line-height: 1.35;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .dt-related-price {
          margin: 0;
          color: var(--brand);
          font-size: 0.85rem;
          font-weight: 800;
        }

        /* ---------- Fixed order bar (pola Shopee: cart | qty | CTA besar) ---------- */
        .dt-bar {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 100003;
          padding: 9px 14px calc(env(safe-area-inset-bottom, 0px) + 9px);
          background: rgba(20, 12, 12, 0.95);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          border-top: 1px solid rgba(255, 255, 255, 0.11);
          box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.35);
        }
        .dt-bar-inner {
          max-width: 560px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .dt-bar-cart {
          position: relative;
          flex: 0 0 48px;
          width: 48px;
          height: 48px;
          border: none;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.14);
          color: #fff;
          font-size: 1.1rem;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.15s ease;
        }
        .dt-bar-cart:hover { background: rgba(255, 255, 255, 0.22); }
        .dt-bar-cart:active { transform: scale(0.94); }
        .dt-bar-badge {
          position: absolute;
          top: -2px;
          right: -2px;
          min-width: 21px;
          height: 21px;
          padding: 0 5px;
          border-radius: 999px;
          background: var(--brand);
          border: 2px solid #140c0c;
          color: #fff;
          font-size: 0.65rem;
          font-weight: 800;
          line-height: 17px;
          text-align: center;
        }

        /* Stepper jumlah langsung di bar, seperti Shopee */
        .dt-bar-qty {
          flex: 0 0 auto;
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 3px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.1);
        }
        .dt-bar-qty button {
          width: 34px;
          height: 34px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: #fff;
          font-size: 0.95rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.15s ease;
        }
        .dt-bar-qty button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.14); }
        .dt-bar-qty button:disabled { opacity: 0.3; cursor: default; }
        .dt-bar-qty span {
          min-width: 26px;
          text-align: center;
          font-size: 0.95rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .dt-bar-order {
          flex: 1 1 auto;
          min-width: 0;
          min-height: 48px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 1px;
          padding: 0 16px;
          border: none;
          border-radius: 8px;
          background: var(--brand);
          color: #fff;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(255, 107, 53, 0.4);
          transition: background 0.2s ease, transform 0.12s ease;
        }
        .dt-bar-order:hover { background: var(--brand-dark); }
        .dt-bar-order:active { transform: scale(0.985); }
        .dt-bar-order-label {
          font-size: 0.72rem;
          font-weight: 600;
          opacity: 0.9;
          line-height: 1;
        }
        .dt-bar-order-price {
          font-size: 1rem;
          font-weight: 800;
          line-height: 1.1;
          font-variant-numeric: tabular-nums;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 100%;
        }

        /* Tombol tambah-ke-keranjang: ikut jadi hijau singkat sebagai konfirmasi */
        .dt-bar-add {
          flex: 0 0 48px;
          width: 48px;
          height: 48px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.06);
          color: #fff;
          font-size: 1rem;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.12s ease;
        }
        .dt-bar-add:hover { background: rgba(255, 255, 255, 0.12); }
        .dt-bar-add:active { transform: scale(0.94); }
        .dt-bar-add.is-added {
          background: #15803d;
          border-color: transparent;
          animation: dt-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        @keyframes dt-pop {
          from { transform: scale(0.82); }
          to { transform: scale(1); }
        }

        .dt-foot {
          margin: 22px 0 0;
          text-align: center;
          color: rgba(255, 255, 255, 0.26);
          font-size: 0.7rem;
          letter-spacing: 0.5px;
        }

        @media (min-width: 400px) {
          .dt-name { font-size: 1.3rem; }
          .dt-price-main { font-size: 1.6rem; }
        }

        @media (min-width: 768px) {
          .dt { padding-top: calc(env(safe-area-inset-top, 0px) + 30px); }
          .dt-inner { max-width: 620px; }
          .dt-bar-inner { max-width: 620px; }
        }

        @media (max-width: 359px) {
          .dt { padding-left: 12px; padding-right: 12px; }
          .dt-top { margin-left: -12px; margin-right: -12px; padding-left: 12px; padding-right: 12px; }
          .dt-name { font-size: 1.05rem; }
          .dt-price-main { font-size: 1.28rem; }
          .dt-panel { padding: 13px; }
          .dt-bar { padding-left: 10px; padding-right: 10px; }
          .dt-bar-inner { gap: 8px; }
          .dt-bar-cart { flex-basis: 44px; width: 44px; height: 44px; font-size: 1rem; }
          .dt-bar-qty button { width: 30px; height: 30px; font-size: 0.85rem; }
          .dt-bar-qty span { min-width: 22px; font-size: 0.88rem; }
          .dt-bar-order { font-size: 0.85rem; min-height: 44px; padding: 0 10px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .dt-related-card, .dt-bar-order, .dt-bar-cart, .dt-bar-add { transition: none; }
          .dt-bar-add.is-added { animation: none; }
        }
      `}</style>

      <div className="dt-inner">
        <div className="dt-top">
          <button type="button" className="dt-back" onClick={handleBack}>
            <i className="fas fa-arrow-left" aria-hidden="true"></i> Kembali
          </button>
          <span className="dt-top-title">{name}</span>
        </div>

        <div className="dt-media">
          <div className="dt-badges">
            {item.is_best_seller && <span className="dt-badge">Best Seller</span>}
            {item.category && <span className="dt-badge dt-badge-cat">{item.category}</span>}
          </div>
          <Image
            src={safeImageSrc(item.image, FALLBACK_IMAGE)}
            alt={name}
            fill
            sizes="(max-width: 768px) 100vw, 620px"
            preload
            unoptimized={isRemoteUrl(item.image)}
          />
        </div>

        <div className="dt-panel">
          <div>
            <h1 className="dt-name">{name}</h1>
            <div className="dt-meta">
              {rating > 0 && (
                <span className="dt-rating">
                  <i className="fas fa-star" aria-hidden="true"></i>
                  {rating.toFixed(1)}
                </span>
              )}
              {Number(item.reviews) > 0 && (
                <span className="dt-sold">{Number(item.reviews)} ulasan</span>
              )}
            </div>
          </div>

          <p className="dt-price">
            <span className="dt-price-main">{formatRupiah(item.price)}</span>
            <span className="dt-price-unit">/ porsi</span>
          </p>

          {description && (
            <div>
              <p className="dt-desc">{visibleDescription}</p>
              {description.length > 240 && (
                <button type="button" className="dt-more" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? 'Tampilkan lebih sedikit' : 'Baca selengkapnya'}
                </button>
              )}
            </div>
          )}

          <div className="dt-qty">
            <span className="dt-qty-label">Jumlah</span>
            <div className="dt-stepper">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Kurangi jumlah"
              >
                <i className="fas fa-minus" aria-hidden="true"></i>
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(MAX_QTY, q + 1))}
                disabled={quantity >= MAX_QTY}
                aria-label="Tambah jumlah"
              >
                <i className="fas fa-plus" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div className="dt-total">
            <span>Subtotal</span>
            <strong>{formatRupiah(item.price * quantity)}</strong>
          </div>
        </div>

        {outlets.length > 0 && (
          <div className="dt-block">
            <p className="dt-block-title">Tersedia di Outlet</p>
            {outlets.map((outlet) => (
              <div key={outlet.slug} className="dt-outlet">
                <i className="fas fa-store" aria-hidden="true"></i>
                <span>
                  <strong>{outlet.name}</strong>
                  {outlet.address}
                </span>
              </div>
            ))}
          </div>
        )}

        {related.length > 0 && (
          <div className="dt-block">
            <p className="dt-block-title">Menu Serupa</p>
            <div className="dt-related">
              {related.map((rel) => {
                const relSrc = safeImageSrc(rel.image, FALLBACK_IMAGE);
                return (
                <Link key={rel.id} href={`/menu/${rel.id}`} className="dt-related-card">
                  <div className="dt-related-media">
                    <Image
                      src={relSrc}
                      alt={displayName(rel) || rel.name}
                      fill
                      sizes="62px"
                      unoptimized={isRemoteUrl(relSrc)}
                    />
                  </div>
                  <div className="dt-related-body">
                    <p className="dt-related-name">{displayName(rel) || rel.name}</p>
                    <p className="dt-related-price">{formatRupiah(rel.price)}</p>
                  </div>
                </Link>
                );
              })}
            </div>
          </div>
        )}

        <p className="dt-foot">Svarga Dimsum &copy; {new Date().getFullYear()}</p>
      </div>

      {/* Bar tombol fixed: selalu terlihat, tidak ikut ter-scroll. */}
      <div className="dt-bar">
        <div className="dt-bar-inner">
          <button
            type="button"
            className="dt-bar-cart"
            onClick={requestCartOpen}
            aria-label="Lihat dan ubah isi keranjang"
          >
            <i className="fas fa-shopping-bag" aria-hidden="true"></i>
            {cartCount > 0 && <span className="dt-bar-badge">{cartCount}</span>}
          </button>

          <div className="dt-bar-qty" role="group" aria-label="Jumlah pesanan">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label="Kurangi jumlah"
            >
              <i className="fas fa-minus" aria-hidden="true"></i>
            </button>
            <span aria-live="polite">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(MAX_QTY, q + 1))}
              disabled={quantity >= MAX_QTY}
              aria-label="Tambah jumlah"
            >
              <i className="fas fa-plus" aria-hidden="true"></i>
            </button>
          </div>

          <button
            type="button"
            className={`dt-bar-add ${added ? 'is-added' : ''}`}
            onClick={handleAddToCart}
            aria-label={`Tambah ${quantity} ${name} ke keranjang`}
          >
            <i className={`fas ${added ? 'fa-check' : 'fa-cart-plus'}`} aria-hidden="true"></i>
          </button>

          <button type="button" className="dt-bar-order" onClick={handleBuyNow}>
            <span className="dt-bar-order-label">Pesan Sekarang</span>
            <span className="dt-bar-order-price">{formatRupiah(item.price * quantity)}</span>
          </button>
        </div>
      </div>

      <style>{`
        .oc-overlay { z-index: 100020; }
        .cart-overlay { z-index: 100021; }
        .cart-sidebar-modern { z-index: 100022; }
      `}</style>
    </div>
  );
}
