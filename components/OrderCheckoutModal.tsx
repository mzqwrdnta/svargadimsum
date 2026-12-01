'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import {
  CartItem,
  CheckoutRequest,
  MAX_QTY_PER_ITEM,
  clearCart,
  decrementItem,
  incrementItem,
  subscribeToCheckoutRequest,
} from '@/lib/cart';
import { lockBodyScroll } from '@/lib/scroll-lock';
import { createOrderInvoiceImage } from '@/lib/order-invoice';
import { useCart } from './useCart';
import {
  CheckoutErrors,
  CheckoutForm,
  DELIVERY_METHODS,
  MenuItem,
  Outlet,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  defaultBookingSchedule,
  formatDateID,
  formatRupiah,
  normalizePhone,
  resolveOrderItems,
  resolveOutletPhone,
  todayISODate,
  validateCheckout,
} from '@/lib/order';

const PROFILE_STORAGE_KEY = 'svarga_checkout_profile';

function createInitialForm(): CheckoutForm {
  const schedule = defaultBookingSchedule();
  let saved: Partial<CheckoutForm> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
  }
  return {
    customerName: typeof saved.customerName === 'string' ? saved.customerName : '',
    customerPhone: typeof saved.customerPhone === 'string' ? saved.customerPhone : '',
    deliveryMethod: DELIVERY_METHODS[0],
    orderNotes: '',
    paymentMethod: 'qris',
    outletSlug: typeof saved.outletSlug === 'string' ? saved.outletSlug : '',
    bookingDate: schedule.bookingDate,
    bookingTime: schedule.bookingTime,
  };
}

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export default function OrderCheckoutModal({
  initialRequest,
}: {
  initialRequest?: CheckoutRequest | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const cart = useCart();
  const [directItem, setDirectItem] = useState<Omit<CartItem, 'quantity'> | null>(null);
  const [directQty, setDirectQty] = useState(1);
  const [form, setForm] = useState<CheckoutForm>(createInitialForm);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [notice, setNotice] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [waFallbackUrl, setWaFallbackUrl] = useState<string | null>(null);
  const [invoiceResult, setInvoiceResult] = useState<{
    key: string;
    file?: File;
    error?: string;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const initialHandledRef = useRef(false);

  const order = useMemo(() => {
    const source = directItem
      ? [{ id: directItem.id, quantity: directQty }]
      : cart.map((item) => ({ id: item.id, quantity: item.quantity }));
    return resolveOrderItems(source, menuItems);
  }, [cart, directItem, directQty, menuItems]);

  // Exact match only (never silently route to wrong outlet if user hasn't picked a valid one)
  const selectedOutlet = useMemo(
    () => outlets.find((o) => o.slug === form.outletSlug),
    [outlets, form.outletSlug],
  );

  const message = useMemo(() => {
    if (order.lines.length === 0 || !selectedOutlet) return '';
    return buildWhatsAppMessage(order, form, selectedOutlet);
  }, [order, form, selectedOutlet]);

  const invoiceFile = invoiceResult?.key === message ? invoiceResult.file ?? null : null;
  const invoiceImageError = invoiceResult?.key === message ? invoiceResult.error ?? '' : '';

  useEffect(() => {
    if (loadState !== 'ready' || !message || !selectedOutlet) return;

    let cancelled = false;
    void createOrderInvoiceImage(order, form, selectedOutlet)
      .then((file) => {
        if (!cancelled) setInvoiceResult({ key: message, file });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setInvoiceResult({
            key: message,
            error: error instanceof Error ? error.message : 'Gambar invoice gagal dibuat.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [form, loadState, message, order, selectedOutlet]);

  const loadReferenceData = useCallback(async () => {
    setLoadState('loading');
    try {
      const supabase = createClient();
      const [menuResult, outletResult] = await Promise.all([
        supabase
          .from('menu_items')
          .select('id, name, price, is_available, image')
          .order('sort_order', { ascending: true }),
        supabase
          .from('outlets')
          .select('id, slug, name, address, hours, phone, is_active')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      ]);

      if (menuResult.error) throw menuResult.error;
      if (outletResult.error) throw outletResult.error;

      setMenuItems((menuResult.data as MenuItem[]) || []);
      const activeOutlets = (outletResult.data as Outlet[]) || [];
      setOutlets(activeOutlets);

      setForm((prev) => {
        const validSaved = activeOutlets.some((o) => o.slug === prev.outletSlug);
        const nextSlug = validSaved
          ? prev.outletSlug
          : activeOutlets[0]?.slug || '';
        return { ...prev, outletSlug: nextSlug };
      });
      setLoadState('ready');
    } catch {
      setLoadState('error');
    }
  }, []);

  const openCheckout = useCallback(
    (detail?: CheckoutRequest) => {
      setForm(createInitialForm());
      setErrors({});
      setNotice('');
      setCopyStatus('');
      setWaFallbackUrl(null);
      setInvoiceResult(null);
      setDirectItem(detail?.item ?? null);
      setDirectQty(Math.min(MAX_QTY_PER_ITEM, Math.max(1, detail?.quantity ?? 1)));
      setIsOpen(true);
      void loadReferenceData();
    },
    [loadReferenceData],
  );

  useEffect(() => {
    if (initialRequest !== undefined && !initialHandledRef.current) {
      initialHandledRef.current = true;
      openCheckout(initialRequest ?? undefined);
    }
  }, [initialRequest, openCheckout]);

  useEffect(() => subscribeToCheckoutRequest(openCheckout), [openCheckout]);

  useEffect(() => {
    if (!isOpen) return;

    const release = lockBodyScroll();
    const focusTimer = window.setTimeout(() => nameRef.current?.focus(), 120);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      release();
    };
  }, [isOpen, isSubmitting]);

  function closeModal() {
    setIsOpen(false);
    setErrors({});
    setNotice('');
    setCopyStatus('');
    setWaFallbackUrl(null);
  }

  function updateField<K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, items: undefined }));
  }

  function saveCheckoutProfile(nextForm: CheckoutForm) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({
          customerName: nextForm.customerName.trim(),
          customerPhone: nextForm.customerPhone.trim(),
          outletSlug: nextForm.outletSlug,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }

  async function submitOrder() {
    if (isSubmitting) return;

    if (outlets.length === 0) {
      setErrors({ outletSlug: 'Maaf, belum ada outlet aktif yang tersedia saat ini.' });
      return;
    }

    const nextErrors = validateCheckout(form, order, outlets);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    if (!selectedOutlet) {
      setErrors({ outletSlug: 'Silakan pilih outlet tujuan pesanan.' });
      return;
    }
    if (order.lines.length === 0 || !message) {
      setErrors({ items: 'Pesanan kosong. Silakan pilih menu terlebih dahulu.' });
      return;
    }
    if (!invoiceFile) {
      setNotice(invoiceImageError || 'Gambar invoice masih disiapkan. Silakan coba beberapa saat lagi.');
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    saveCheckoutProfile(form);

    const targetPhone = resolveOutletPhone(selectedOutlet);
    const url = buildWhatsAppUrl(targetPhone, message);
    const canShareImage =
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [invoiceFile] });

    if (canShareImage) {
      try {
        await navigator.share({
          files: [invoiceFile],
          title: 'Invoice Pesanan Svarga Dimsum',
          text: message,
        });
        if (!directItem) clearCart();
        closeModal();
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          setNotice('Berbagi invoice dibatalkan. Pesanan tetap tersimpan di keranjang.');
        } else {
          setNotice(
            error instanceof Error
              ? `Invoice gagal dibagikan: ${error.message}`
              : 'Invoice gagal dibagikan. Pesanan tetap tersimpan di keranjang.',
          );
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const downloadUrl = URL.createObjectURL(invoiceFile);
    const downloadLink = document.createElement('a');
    downloadLink.href = downloadUrl;
    downloadLink.download = invoiceFile.name;
    downloadLink.click();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);

    window.open(url, '_blank', 'noopener,noreferrer');
    setWaFallbackUrl(url);
    setNotice(
      'Gambar invoice sudah diunduh. Lampirkan file invoice-svarga-dimsum.png di WhatsApp sebelum mengirim. Jika WhatsApp belum terbuka, gunakan tombol Buka WhatsApp Manual.',
    );
    setIsSubmitting(false);
  }

  async function handleCopyMessage() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopyStatus('Teks pesanan disalin! Tempelkan ke WhatsApp outlet.');
    } catch {
      setCopyStatus('Gagal menyalin otomatis. Salin dari kotak pesan di atas.');
    }
  }

  const title = directItem ? `Pesan ${directItem.name}` : 'Checkout Keranjang';

  return (
    <div
      className={`oc-overlay ${isOpen ? 'active' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) closeModal();
      }}
      aria-hidden={!isOpen}
    >
      <div className="oc-modal" role="dialog" aria-modal="true" aria-label={title}>
        <style>{`
          .oc-overlay {
            position: fixed; inset: 0; background: rgba(0,0,0,0.6);
            backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
            z-index: 100000;
            display: flex; align-items: flex-end; justify-content: center;
            opacity: 0; pointer-events: none; transition: opacity 0.25s;
            padding: 0;
          }
          @media (min-width: 480px) {
            .oc-overlay { align-items: center; padding: 1rem; }
          }
          .oc-overlay.active { opacity: 1; pointer-events: auto; }
          .oc-modal {
            background: #fff; width: 100%; max-width: 500px;
            border-radius: 24px 24px 0 0; overflow: hidden;
            transform: translateY(100%); transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
            max-height: 92dvh; display: flex; flex-direction: column;
          }
          @media (min-width: 480px) {
            .oc-modal { border-radius: 24px; transform: translateY(20px); }
          }
          .oc-overlay.active .oc-modal { transform: translateY(0); }
          .oc-header {
            flex: 0 0 auto;
            padding: 1.05rem 1.25rem; border-bottom: 1px solid #eee;
            display: flex; justify-content: space-between;
            align-items: center; gap: 1rem;
          }
          .oc-header h3 {
            margin: 0; font-size: 1.05rem; color: #2B1717; font-weight: 800;
            line-height: 1.3;
          }
          .oc-close {
            flex: 0 0 auto;
            background: none; border: none; font-size: 1.5rem;
            cursor: pointer; color: #888; line-height: 1;
            width: 36px; height: 36px; border-radius: 50%;
          }
          .oc-close:hover:not(:disabled) { background: #f5f5f5; }
          .oc-close:disabled { opacity: 0.4; cursor: not-allowed; }
          .oc-body {
            flex: 1 1 auto; min-height: 0;
            overflow-y: auto; overscroll-behavior: contain;
            -webkit-overflow-scrolling: touch;
            padding: 1.2rem 1.25rem calc(env(safe-area-inset-bottom, 0px) + 1.2rem);
          }
          .oc-group { margin-bottom: 1rem; }
          .oc-row { display: flex; gap: 10px; }
          .oc-row > * { flex: 1; min-width: 0; }
          .oc-label { font-size: 0.84rem; font-weight: 600; color: #444; }
          .oc-input {
            width: 100%; padding: 10px 13px; border: 1px solid #ddd;
            border-radius: 10px; font-size: 0.94rem; margin-top: 4px;
            background: #fcfcfc; transition: border 0.2s; font-family: inherit;
          }
          .oc-input:focus { border-color: #FF6B35; outline: none; background: #fff; }
          .oc-input.error { border-color: #d32f2f; background: #fffafa; }
          .oc-error { color: #d32f2f; font-size: 0.78rem; margin-top: 4px; font-weight: 600; }
          .oc-hint { color: #888; font-size: 0.74rem; margin-top: 4px; }
          .oc-char { font-size: 0.74rem; color: #888; }
          .oc-summary {
            background: #f9f9f9; padding: 12px; border-radius: 12px;
            margin-bottom: 1rem; font-size: 0.9rem; border: 1px solid #f0f0f0;
          }
          .oc-line {
            display: flex; justify-content: space-between; align-items: center; gap: 10px;
            padding: 7px 0; border-bottom: 1px dashed #e5e5e5;
          }
          .oc-line:last-of-type { border-bottom: none; }
          .oc-line-name { flex: 1 1 auto; min-width: 0; font-weight: 600; color: #2B1717; }
          .oc-line-ctrl {
            display: inline-flex; align-items: center; gap: 6px;
            background: #eee; padding: 2px 6px; border-radius: 999px; flex-shrink: 0;
          }
          .oc-line-ctrl button {
            width: 22px; height: 22px; border: none; border-radius: 50%;
            background: #fff; color: #2B1717; font-weight: 800; cursor: pointer;
            display: inline-flex; align-items: center; justify-content: center;
            font-size: 0.75rem;
          }
          .oc-line-ctrl span { min-width: 18px; text-align: center; font-weight: 700; font-size: 0.82rem; }
          .oc-line-amount { flex: 0 0 auto; white-space: nowrap; font-weight: 700; color: #2B1717; }
          .oc-total {
            display: flex; justify-content: space-between; align-items: baseline; gap: 10px;
            margin-top: 8px; padding-top: 10px; border-top: 1px solid #ddd;
            font-size: 1.05rem; color: #2B1717;
          }
          .oc-total strong { color: #FF6B35; }
          .oc-outlet-card {
            background: #fff8f4; border: 1px solid #fed7aa; border-radius: 12px;
            padding: 10px 12px; margin-bottom: 1rem; font-size: 0.8rem; color: #5c3a21;
            line-height: 1.5;
          }
          .oc-outlet-card strong { display: block; color: #2B1717; font-size: 0.86rem; margin-bottom: 2px; }
          .oc-preview {
            margin-top: 8px; overflow: hidden; border: 1px solid #f0dfd5;
            border-radius: 16px; background: #fff; color: #38231c;
            box-shadow: 0 8px 24px rgba(80, 38, 20, 0.08);
          }
          .oc-invoice-head {
            padding: 16px; background: linear-gradient(135deg, #fff4ed, #fffaf6);
            border-bottom: 1px dashed #e6c8b7;
          }
          .oc-invoice-brand {
            margin: 0; color: #2B1717; font-size: 0.92rem; font-weight: 800;
          }
          .oc-invoice-kicker {
            margin: 4px 0 0; color: #9a6a55; font-size: 0.72rem;
            letter-spacing: 0.08em; text-transform: uppercase;
          }
          .oc-invoice-body { padding: 14px 16px; }
          .oc-invoice-items { margin: 0 0 12px; padding: 0 0 10px; list-style: none; border-bottom: 1px dashed #eadfd9; }
          .oc-invoice-item {
            display: flex; justify-content: space-between; gap: 12px;
            padding: 5px 0; font-size: 0.78rem; line-height: 1.4;
          }
          .oc-invoice-item-name { min-width: 0; color: #5b453d; }
          .oc-invoice-item-price { flex: 0 0 auto; color: #38231c; font-weight: 700; }
          .oc-invoice-total {
            display: flex; justify-content: space-between; gap: 12px;
            margin: 0 0 12px; padding-bottom: 12px; border-bottom: 1px solid #f1e8e3;
            color: #2B1717; font-size: 0.82rem; font-weight: 800;
          }
          .oc-invoice-total strong { color: #e85a25; white-space: nowrap; }
          .oc-invoice-fields { display: grid; gap: 9px; margin: 0; }
          .oc-invoice-field {
            display: grid; grid-template-columns: minmax(110px, 0.8fr) minmax(0, 1.2fr);
            gap: 10px; font-size: 0.76rem; line-height: 1.45;
          }
          .oc-invoice-field dt { color: #947669; }
          .oc-invoice-field dd { margin: 0; color: #38231c; font-weight: 600; overflow-wrap: anywhere; }
          .oc-invoice-footer {
            margin: 0; padding: 12px 16px; background: #fffaf6;
            border-top: 1px dashed #e6c8b7; color: #765244;
            font-size: 0.72rem; line-height: 1.55; text-align: center;
          }
          .oc-preview-label {
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            margin: 12px 0 0;
          }
          .oc-info {
            background: #FFF5F0; padding: 10px; border-radius: 10px;
            font-size: 0.82rem; color: #FF6B35; margin-bottom: 1rem; font-weight: 600;
            display: flex; gap: 8px; align-items: flex-start; line-height: 1.5;
          }
          .oc-info i { flex: 0 0 auto; margin-top: 3px; }
          .oc-notice {
            background: #fff8e1; border: 1px solid #f0c36d; color: #7a5800;
            padding: 10px; border-radius: 10px; font-size: 0.82rem;
            margin-bottom: 1rem; line-height: 1.5;
          }
          .oc-submit {
            width: 100%; min-height: 48px; padding: 12px 14px;
            background: #FF6B35; color: #fff;
            border: none; border-radius: 12px; font-size: 0.95rem; font-weight: 700;
            cursor: pointer; margin-top: 0.8rem; transition: background 0.2s, transform 0.15s;
            display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          }
          .oc-submit:hover:not(:disabled) { background: #e85a25; }
          .oc-submit:active:not(:disabled) { transform: scale(0.985); }
          .oc-submit:disabled { background: #ffbba1; cursor: not-allowed; }
          .oc-submit-secondary {
            background: #f1f5f9; color: #1e293b; margin-top: 0.5rem;
          }
          .oc-submit-secondary:hover:not(:disabled) { background: #e2e8f0; }
          .oc-qty-btn {
            width: 32px; height: 32px; border-radius: 8px; border: none;
            cursor: pointer; font-weight: bold; font-size: 1.1rem;
            display: flex; align-items: center; justify-content: center;
            background: #eee; color: #333; transition: background 0.2s;
          }
          .oc-qty-btn:hover:not(:disabled) { background: #ddd; }
          .oc-qty-btn:disabled { opacity: 0.35; cursor: not-allowed; }
          .oc-qty-plus { background: #FF6B35; color: #fff; }
          .oc-qty-plus:hover:not(:disabled) { background: #e85a25; }
          .oc-qtyrow {
            display: flex; align-items: center; justify-content: space-between; gap: 12px;
            padding: 11px 13px; margin-bottom: 1rem;
            background: #fcfcfc; border: 1px solid #e2e2e2; border-radius: 12px;
          }
          .oc-qtygroup {
            display: flex; align-items: center; gap: 6px;
            padding: 3px; border-radius: 999px; background: #f0f0f0;
          }
          .oc-qty-value {
            min-width: 26px; text-align: center; color: #2B1717;
            font-variant-numeric: tabular-nums;
          }
          .oc-fieldhead {
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
          }
          .oc-submit-link { text-decoration: none; margin-top: 0.6rem; }
          .oc-loading { text-align: center; padding: 2.5rem 1rem; color: #888; }
          .oc-loading p { margin: 0.8rem 0 0; }
          .oc-spinner { font-size: 1.6rem; }
          .oc-empty { text-align: center; padding: 2rem 1rem; color: #999; }
          .oc-empty p { margin: 0 0 0.8rem; }

          @media (max-width: 380px) {
            .oc-body { padding-left: 1rem; padding-right: 1rem; }
            .oc-row { flex-direction: column; gap: 0; }
            .oc-header h3 { font-size: 0.98rem; }
            .oc-total { font-size: 1rem; }
            .oc-line { font-size: 0.84rem; }
          }

          @media (prefers-reduced-motion: reduce) {
            .oc-overlay, .oc-modal { transition: none; }
          }
        `}</style>

        <div className="oc-header">
          <h3>{title}</h3>
          <button type="button" className="oc-close" onClick={closeModal} disabled={isSubmitting} aria-label="Tutup">
            &times;
          </button>
        </div>

        <div className="oc-body">
          {loadState === 'loading' && (
            <div className="oc-loading" role="status">
              <i className="fas fa-spinner fa-spin oc-spinner" aria-hidden="true"></i>
              <p>Memuat data menu &amp; outlet...</p>
            </div>
          )}

          {loadState === 'error' && (
            <div className="oc-empty">
              <p>Gagal memuat data menu &amp; outlet. Periksa koneksi internet Anda.</p>
              <button type="button" className="oc-submit" onClick={loadReferenceData}>
                Coba Lagi
              </button>
            </div>
          )}

          {loadState === 'ready' && (
            <>
              {order.issues.map((issue) => (
                <div key={issue} className="oc-notice">{issue}</div>
              ))}

              {order.lines.length === 0 ? (
                <div className="oc-empty">
                  <p>Keranjang Anda kosong.</p>
                  <button type="button" className="oc-submit" onClick={closeModal}>
                    Kembali ke Menu
                  </button>
                </div>
              ) : (
                <>
                  {directItem && (
                    <div className="oc-qtyrow">
                      <span className="oc-label">Jumlah Porsi</span>
                      <div className="oc-qtygroup">
                        <button
                          type="button"
                          className="oc-qty-btn"
                          onClick={() => setDirectQty((q) => Math.max(1, q - 1))}
                          disabled={directQty <= 1}
                          aria-label="Kurangi jumlah"
                        >
                          <i className="fas fa-minus" aria-hidden="true"></i>
                        </button>
                        <strong className="oc-qty-value">{directQty}</strong>
                        <button
                          type="button"
                          className="oc-qty-btn oc-qty-plus"
                          onClick={() => setDirectQty((q) => Math.min(MAX_QTY_PER_ITEM, q + 1))}
                          disabled={directQty >= MAX_QTY_PER_ITEM}
                          aria-label="Tambah jumlah"
                        >
                          <i className="fas fa-plus" aria-hidden="true"></i>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="oc-summary">
                    {order.lines.map((line) => (
                      <div key={line.menuItemId} className="oc-line">
                        <span className="oc-line-name">{line.name}</span>
                        {!directItem && (
                          <div className="oc-line-ctrl">
                            <button
                              type="button"
                              onClick={() => decrementItem(line.menuItemId)}
                              aria-label={`Kurangi ${line.name}`}
                            >
                              -
                            </button>
                            <span>{line.quantity}</span>
                            <button
                              type="button"
                              onClick={() => incrementItem(line.menuItemId)}
                              aria-label={`Tambah ${line.name}`}
                            >
                              +
                            </button>
                          </div>
                        )}
                        {directItem && (
                          <span style={{ color: '#64748b', fontSize: '0.82rem' }}>{line.quantity}x</span>
                        )}
                        <span className="oc-line-amount">{formatRupiah(line.lineTotal)}</span>
                      </div>
                    ))}
                    <div className="oc-total">
                      <span>Total ({order.totalQty} item)</span>
                      <strong>{formatRupiah(order.subtotal)}</strong>
                    </div>
                  </div>

                  <div className="oc-group">
                    <div className="oc-fieldhead">
                      <label className="oc-label" htmlFor="oc-name">Nama Lengkap</label>
                      <span className="oc-char">{form.customerName.length}/50</span>
                    </div>
                    <input
                      id="oc-name"
                      ref={nameRef}
                      type="text"
                      className={`oc-input ${errors.customerName ? 'error' : ''}`}
                      placeholder="Masukkan nama Anda"
                      value={form.customerName}
                      onChange={(e) => updateField('customerName', e.target.value.slice(0, 50))}
                      onBlur={(e) => updateField('customerName', e.target.value.trim())}
                    />
                    {errors.customerName && <div className="oc-error">{errors.customerName}</div>}
                  </div>

                  <div className="oc-group">
                    <label className="oc-label" htmlFor="oc-phone">No. WhatsApp</label>
                    <input
                      id="oc-phone"
                      type="tel"
                      inputMode="numeric"
                      className={`oc-input ${errors.customerPhone ? 'error' : ''}`}
                      placeholder="Contoh: 08123456789"
                      value={form.customerPhone}
                      onChange={(e) => updateField('customerPhone', normalizePhone(e.target.value))}
                    />
                    {errors.customerPhone ? (
                      <div className="oc-error">{errors.customerPhone}</div>
                    ) : (
                      <div className="oc-hint">Contoh: 08123456789</div>
                    )}
                  </div>

                  <div className="oc-group oc-row">
                    <div>
                      <label className="oc-label" htmlFor="oc-outlet">Pilih Outlet / Toko</label>
                      <select
                        id="oc-outlet"
                        className={`oc-input ${errors.outletSlug ? 'error' : ''}`}
                        value={form.outletSlug}
                        onChange={(e) => updateField('outletSlug', e.target.value)}
                      >
                        {outlets.length === 0 && <option value="">Belum ada outlet aktif</option>}
                        {outlets.map((o) => (
                          <option key={o.slug} value={o.slug}>{o.name}</option>
                        ))}
                      </select>
                      {errors.outletSlug && <div className="oc-error">{errors.outletSlug}</div>}
                    </div>
                    <div>
                      <label className="oc-label" htmlFor="oc-delivery">Pengiriman</label>
                      <select
                        id="oc-delivery"
                        className={`oc-input ${errors.deliveryMethod ? 'error' : ''}`}
                        value={form.deliveryMethod}
                        onChange={(e) => updateField('deliveryMethod', e.target.value)}
                      >
                        {DELIVERY_METHODS.map((method) => (
                          <option key={method} value={method}>{method}</option>
                        ))}
                      </select>
                      {errors.deliveryMethod && <div className="oc-error">{errors.deliveryMethod}</div>}
                    </div>
                  </div>

                  {selectedOutlet && (
                    <div className="oc-outlet-card">
                      <strong>📍 {selectedOutlet.name}</strong>
                      {selectedOutlet.address && <div>{selectedOutlet.address}</div>}
                      {selectedOutlet.hours && <div>Jam Buka: {selectedOutlet.hours}</div>}
                    </div>
                  )}

                  {form.deliveryMethod !== DELIVERY_METHODS[0] && (
                    <div className="oc-info">
                      <i className="fas fa-info-circle"></i>
                      <span>
                        Biaya delivery ditanggung customer. Customer memesan sendiri via Grab/Gojek/Lalamove dari alamat outlet di atas.
                      </span>
                    </div>
                  )}

                  <div className="oc-group oc-row">
                    <div>
                      <label className="oc-label" htmlFor="oc-date">Tanggal Pengambilan</label>
                      <input
                        id="oc-date"
                        type="date"
                        className={`oc-input ${errors.bookingDate ? 'error' : ''}`}
                        value={form.bookingDate}
                        min={todayISODate()}
                        onChange={(e) => updateField('bookingDate', e.target.value)}
                      />
                      {errors.bookingDate && <div className="oc-error">{errors.bookingDate}</div>}
                    </div>
                    <div>
                      <label className="oc-label" htmlFor="oc-time">Jam Pengambilan</label>
                      <input
                        id="oc-time"
                        type="time"
                        step={300}
                        className={`oc-input ${errors.bookingTime ? 'error' : ''}`}
                        value={form.bookingTime}
                        onChange={(e) => updateField('bookingTime', e.target.value)}
                      />
                      {errors.bookingTime && <div className="oc-error">{errors.bookingTime}</div>}
                    </div>
                  </div>

                  <div className="oc-group">
                    <label className="oc-label" htmlFor="oc-notes">Catatan Pesanan (opsional)</label>
                    <input
                      id="oc-notes"
                      type="text"
                      className="oc-input"
                      placeholder="Mis. saos dipisah, extra chili oil, kode voucher..."
                      maxLength={200}
                      value={form.orderNotes}
                      onChange={(e) => updateField('orderNotes', e.target.value)}
                    />
                  </div>

                  {notice && <div className="oc-notice">{notice}</div>}

                  {message && (
                    <>
                      <div className="oc-preview-label">
                        <span className="oc-label" id="oc-preview">Pratinjau invoice untuk Admin Outlet</span>
                      </div>
                      <article className="oc-preview" aria-labelledby="oc-preview">
                        <header className="oc-invoice-head">
                          <p className="oc-invoice-brand">Hallo admin <strong>SVARGA DIMSUM</strong></p>
                          <p className="oc-invoice-kicker">Ringkasan pemesanan</p>
                        </header>
                        <div className="oc-invoice-body">
                          <ul className="oc-invoice-items" aria-label="Daftar pesanan">
                            {order.lines.map((line) => (
                              <li key={line.menuItemId} className="oc-invoice-item">
                                <span className="oc-invoice-item-name">
                                  {line.name} × {line.quantity} @ {formatRupiah(line.unitPrice)}
                                </span>
                                <span className="oc-invoice-item-price">{formatRupiah(line.lineTotal)}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="oc-invoice-total">
                            <span>Total ({order.totalQty} item)</span>
                            <strong>{formatRupiah(order.subtotal)}</strong>
                          </div>
                          <dl className="oc-invoice-fields">
                            <div className="oc-invoice-field"><dt>Nama</dt><dd>{form.customerName.trim() || '-'}</dd></div>
                            <div className="oc-invoice-field"><dt>Catatan</dt><dd>{form.orderNotes.trim() || '-'}</dd></div>
                            <div className="oc-invoice-field"><dt>No telp</dt><dd>{form.customerPhone.trim() || '-'}</dd></div>
                            <div className="oc-invoice-field"><dt>Jenis Pembayaran</dt><dd>{form.paymentMethod.toUpperCase()} (Wajib Kirim Bukti Transfer)</dd></div>
                            <div className="oc-invoice-field">
                              <dt>Waktu pengambilan</dt>
                              <dd>{form.bookingDate ? `${formatDateID(form.bookingDate)} @ ${form.bookingTime}` : '-'}</dd>
                            </div>
                            <div className="oc-invoice-field"><dt>Outlet</dt><dd>{selectedOutlet?.name || '-'}</dd></div>
                            <div className="oc-invoice-field"><dt>metode</dt><dd>{form.deliveryMethod || '-'}</dd></div>
                            <div className="oc-invoice-field"><dt>Alamat Toko</dt><dd>{selectedOutlet?.address || '-'}</dd></div>
                          </dl>
                        </div>
                        <footer className="oc-invoice-footer">
                          Terima kasih sudah order di Svarga Dimsum🥟<br />
                          Semoga Suka dengan Produk kami, Mohon bantuan Story di instagram/Whatapps, Karna support dari kalian adalah semangat kami🙌🏻
                        </footer>
                      </article>
                      <p className="oc-hint">Invoice dibagikan sebagai gambar PNG. Pilih WhatsApp dari menu berbagi, lalu kirim invoice ke outlet.</p>
                      {invoiceImageError && <div className="oc-error" role="alert">{invoiceImageError}</div>}
                    </>
                  )}

                  <button
                    type="button"
                    className="oc-submit"
                    onClick={() => void submitOrder()}
                    disabled={isSubmitting || outlets.length === 0 || !invoiceFile}
                  >
                    {isSubmitting ? (
                      'Menyiapkan invoice...'
                    ) : (
                      <>Bagikan Invoice Gambar <i className="fas fa-share-alt" aria-hidden="true"></i></>
                    )}
                  </button>

                  {waFallbackUrl && (
                    <>
                      <a
                        className="oc-submit oc-submit-link"
                        href={waFallbackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Buka WhatsApp Manual
                      </a>
                      <button
                        type="button"
                        className="oc-submit oc-submit-secondary"
                        onClick={() => void handleCopyMessage()}
                      >
                        Salin Pesan Pesanan
                      </button>
                      {copyStatus && <div className="oc-hint" style={{ textAlign: 'center' }}>{copyStatus}</div>}
                    </>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
