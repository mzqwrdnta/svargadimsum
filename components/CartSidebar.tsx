'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  decrementItem,
  getCartCount,
  getCartSubtotal,
  incrementItem,
  removeItem,
  requestCheckout,
  subscribeToCartOpenRequest,
} from '@/lib/cart';
import { formatRupiah, isRemoteUrl, safeImageSrc } from '@/lib/order';
import { useCart } from './useCart';

const FALLBACK_CART_IMAGE = '/img/DimsumMentai.jpeg';

export default function CartSidebar() {
  const cart = useCart();
  const [isActive, setIsActive] = useState(false);

  useEffect(() => subscribeToCartOpenRequest(() => setIsActive(true)), []);

  const totalItems = getCartCount(cart);
  const totalAmount = getCartSubtotal(cart);

  const checkout = () => {
    if (cart.length === 0) return;
    requestCheckout();
    setIsActive(false);
  };

  return (
    <>
      <style>{`
        .floating-toggles-container {
          position: fixed;
          bottom: 30px;
          right: 30px;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 15px;
          z-index: 10003;
          transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
        }
        .floating-toggles-container.toggles-hidden {
          opacity: 0;
          pointer-events: none;
          transform: translateY(30px);
        }
        .cart-toggle-btn {
          width: 60px;
          height: 60px;
          background: #2B1717;
          color: white;
          border: none;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          cursor: pointer;
          box-shadow: 0 10px 25px rgba(0,0,0,0.2);
          position: relative;
          transition: transform 0.3s;
        }
        .wa-toggle-btn {
          width: 60px;
          height: 60px;
          background: #25D366;
          color: white;
          border: none;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.8rem;
          cursor: pointer;
          box-shadow: 0 10px 25px rgba(37, 211, 102, 0.3);
          transition: all 0.3s;
          text-decoration: none;
        }
        .cart-toggle-btn:hover, .wa-toggle-btn:hover {
          transform: scale(1.1);
        }
        .cart-count-badge {
          position: absolute;
          top: -2px;
          right: -2px;
          background: #FF6B35;
          color: white;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          font-size: 0.75rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid white;
          z-index: 2;
        }
        .cart-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.5);
          backdrop-filter: blur(4px);
          z-index: 10002;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.4s;
        }
        .cart-overlay.active {
          opacity: 1;
          pointer-events: auto;
        }
        .cart-sidebar-modern {
          position: fixed;
          top: 0;
          right: -450px;
          width: 450px;
          max-width: 100%;
          height: 100dvh;
          background: white;
          z-index: 10005;
          box-shadow: -20px 0 50px rgba(0,0,0,0.1);
          transition: right 0.5s cubic-bezier(0.165, 0.84, 0.44, 1);
          display: flex;
          flex-direction: column;
          visibility: hidden;
        }
        .cart-sidebar-modern.active {
          right: 0;
          visibility: visible;
        }
        .cart-header-modern {
          flex: 0 0 auto;
          padding: calc(env(safe-area-inset-top, 0px) + 1.5rem) 1.5rem 1.5rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #eee;
        }
        .cart-header-modern h3 {
          margin: 0;
          font-size: 1.3rem;
          font-weight: 800;
          color: #2B1717;
        }
        .close-cart-modern {
          flex: 0 0 auto;
          background: #f5f5f5;
          border: none;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          font-size: 1.2rem;
          cursor: pointer;
          transition: background 0.3s;
        }
        .close-cart-modern:hover { background: #e8e8e8; }
        .cart-items-modern {
          flex: 1 1 auto;
          min-height: 0;
          padding: 1.25rem 1.5rem;
          overflow-y: auto;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
        }
        .cart-item-modern {
          display: flex;
          gap: 0.85rem;
          margin-bottom: 1.25rem;
          align-items: flex-start;
        }
        .cart-item-img-modern {
          flex: 0 0 auto;
          width: 64px;
          height: 64px;
          border-radius: 12px;
          object-fit: cover;
          background: #f4f4f4;
        }
        .cart-item-info {
          flex: 1 1 auto;
          min-width: 0;
        }
        .cart-item-info h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 700;
          line-height: 1.35;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .cart-item-info p {
          margin: 4px 0 0;
          color: #FF6B35;
          font-weight: 700;
          font-size: 0.92rem;
        }
        .cart-quantity-controls {
          display: flex;
          align-items: center;
          gap: 4px;
          background: #f4f4f4;
          padding: 4px;
          border-radius: 999px;
          width: fit-content;
          margin-top: 8px;
        }
        .cart-quantity-controls button {
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #fff;
          border: 1px solid #e5e5e5;
          border-radius: 50%;
          cursor: pointer;
          font-size: 0.7rem;
          color: #2B1717;
        }
        .cart-quantity-controls span {
          min-width: 26px;
          text-align: center;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }
        .remove-item-btn {
          flex: 0 0 auto;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          color: #ff4d4d;
          background: none;
          border: none;
          cursor: pointer;
          opacity: 0.6;
        }
        .remove-item-btn:hover { opacity: 1; background: #fef2f2; }
        .cart-empty-state {
          text-align: center;
          margin-top: 3.5rem;
          color: #999;
        }
        .cart-empty-state i {
          display: block;
          font-size: 2.75rem;
          margin-bottom: 1rem;
          opacity: 0.25;
        }
        .cart-empty-state p { margin: 0; }
        .cart-footer-modern {
          flex: 0 0 auto;
          padding: 1.25rem 2rem calc(env(safe-area-inset-bottom, 0px) + 1.25rem);
          background: #fafafa;
          border-top: 1px solid #eee;
        }
        .cart-summary-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 10px;
          margin-bottom: 1rem;
          font-size: 1.1rem;
          font-weight: 800;
        }
        .checkout-btn-modern {
          width: 100%;
          min-height: 50px;
          background: #FF6B35;
          color: white;
          border: none;
          padding: 14px 16px;
          border-radius: 50px;
          font-size: 1rem;
          font-weight: 800;
          cursor: pointer;
        }
        .checkout-btn-modern:disabled {
          background: #ffc7b3;
          cursor: not-allowed;
        }

        @media (max-width: 576px) {
          .floating-toggles-container {
            bottom: calc(env(safe-area-inset-bottom, 0px) + 20px);
            right: 16px;
            gap: 12px;
          }
          .cart-toggle-btn, .wa-toggle-btn {
            width: 54px;
            height: 54px;
            font-size: 1.25rem;
          }
          .cart-count-badge {
            width: 20px;
            height: 20px;
            font-size: 0.68rem;
          }
          .cart-sidebar-modern { width: 100%; right: -100%; }
          .cart-header-modern h3 { font-size: 1.2rem; }
          .cart-items-modern { padding: 1rem 1.25rem; }
          .cart-footer-modern { padding: 1rem 1.25rem calc(env(safe-area-inset-bottom, 0px) + 1rem); }
        }

        @media (max-width: 359px) {
          .cart-item-img-modern { width: 54px; height: 54px; }
          .cart-item-info h4 { font-size: 0.92rem; }
          .cart-summary-row { font-size: 1rem; }
          .checkout-btn-modern { font-size: 0.94rem; }
        }

        @media (prefers-reduced-motion: reduce) {
          .cart-sidebar-modern, .cart-overlay, .floating-toggles-container { transition: none; }
        }
      `}</style>

      <div className={`cart-overlay ${isActive ? 'active' : ''}`} onClick={() => setIsActive(false)} />

      <div className={`floating-toggles-container ${isActive ? 'toggles-hidden' : ''}`}>
        <button className="cart-toggle-btn" onClick={() => setIsActive(!isActive)} title="Buka Keranjang">
          <i className="fas fa-shopping-cart"></i>
          {totalItems > 0 && <span className="cart-count-badge">{totalItems}</span>}
        </button>

        <a
          href="https://wa.me/6282123149872?text=Halo%20Svarga%20Dimsum%2C%20saya%20ingin%20bertanya%20mengenai%20menu%20dan%20layanan..."
          className="wa-toggle-btn"
          target="_blank"
          rel="noopener noreferrer"
          title="Tanya via WhatsApp"
        >
          <i className="fab fa-whatsapp"></i>
        </a>
      </div>

      <div
        className={`cart-sidebar-modern ${isActive ? 'active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Keranjang"
        aria-hidden={!isActive}
      >
        <div className="cart-header-modern">
          <h3>Keranjang Saya</h3>
          <button
            type="button"
            className="close-cart-modern"
            onClick={() => setIsActive(false)}
            aria-label="Tutup keranjang"
          >
            &times;
          </button>
        </div>

        <div className="cart-items-modern">
          {cart.length === 0 ? (
            <div className="cart-empty-state">
              <i className="fas fa-shopping-bag" aria-hidden="true"></i>
              <p>Keranjang Anda masih kosong</p>
            </div>
          ) : (
            cart.map((item) => {
              const imgSrc = safeImageSrc(item.image, FALLBACK_CART_IMAGE);
              return (
              <div className="cart-item-modern" key={item.id}>
                <Image
                  src={imgSrc}
                  alt={item.name}
                  width={64}
                  height={64}
                  className="cart-item-img-modern"
                  unoptimized={isRemoteUrl(imgSrc)}
                />
                <div className="cart-item-info">
                  <h4>{item.name}</h4>
                  <p>{formatRupiah(item.price)}</p>
                  <div className="cart-quantity-controls">
                    <button type="button" onClick={() => decrementItem(item.id)} aria-label={`Kurangi ${item.name}`}>
                      <i className="fas fa-minus" aria-hidden="true"></i>
                    </button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => incrementItem(item.id)} aria-label={`Tambah ${item.name}`}>
                      <i className="fas fa-plus" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
                <button type="button" className="remove-item-btn" onClick={() => removeItem(item.id)} aria-label={`Hapus ${item.name}`}>
                  <i className="fas fa-trash-alt" aria-hidden="true"></i>
                </button>
              </div>
              );
            })
          )}
        </div>

        <div className="cart-footer-modern">
          <div className="cart-summary-row">
            <span>Subtotal</span>
            <span>{formatRupiah(totalAmount)}</span>
          </div>
          <button
            type="button"
            className="checkout-btn-modern"
            onClick={checkout}
            disabled={cart.length === 0}
          >
            Selesaikan Pesanan
          </button>
        </div>
      </div>
    </>
  );
}
