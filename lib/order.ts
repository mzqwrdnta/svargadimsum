export interface MenuItem {
  id: string;
  name: string;
  category?: string | null;
  price: number;
  image?: string | null;
  description?: string | null;
  is_available?: boolean | null;
  is_best_seller?: boolean | null;
  sort_order?: number | null;
  reviews?: number | null;
  stars?: boolean[] | null;
  half_star?: boolean | null;
}

export interface Outlet {
  id?: string;
  slug: string;
  name: string;
  address?: string | null;
  hours?: string | null;
  phone?: string | null;
  map_url?: string | null;
  image?: string | null;
  description?: string | null;
  is_active?: boolean | null;
  sort_order?: number | null;
}

export interface OrderLine {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CheckoutForm {
  customerName: string;
  customerPhone: string;
  deliveryMethod: string;
  orderNotes: string;
  paymentMethod: string;
  outletSlug: string;
  bookingDate: string;
  bookingTime: string;
}

export const DELIVERY_METHODS = ['Ambil Sendiri', 'Delivery Lain'] as const;
export const PAYMENT_METHODS = ['qris'] as const;

export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const ADMIN_WHATSAPP_FALLBACK = '6285213963005';

export interface ResolvedOrder {
  lines: OrderLine[];
  subtotal: number;
  totalQty: number;
  issues: string[];
}

export function displayName(item: MenuItem): string {
  return (item.name || '').trim();
}

export function isRemoteUrl(src: string | null | undefined): boolean {
  return Boolean(src && /^https?:\/\//i.test(src.trim()));
}

export function safeImageSrc(src: string | null | undefined, fallback: string): string {
  const trimmed = (src || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  return fallback;
}

function decodeSlugSafe(value: string): string {
  let current = value;
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

export function toUrlSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function outletUrlSlug(outlet: Pick<Outlet, 'slug' | 'name' | 'id'>): string {
  return toUrlSlug(outlet.slug || '') || toUrlSlug(outlet.name || '') || outlet.id || '';
}

export function findOutletByParam(outlets: Outlet[], rawParam: string): Outlet | undefined {
  const decoded = decodeSlugSafe(rawParam).trim().toLowerCase();
  if (!decoded) return undefined;
  const slugified = toUrlSlug(decoded);

  return outlets.find((outlet) => {
    const dbSlug = (outlet.slug || '').trim().toLowerCase();
    const dbNameSlug = toUrlSlug(outlet.name || '');
    return (
      dbSlug === decoded ||
      (slugified !== '' && (toUrlSlug(dbSlug) === slugified || dbNameSlug === slugified)) ||
      (outlet.id || '').toLowerCase() === decoded
    );
  });
}

export function extractMapEmbedSrc(raw: string | null | undefined): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const srcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
  const candidate = srcMatch?.[1]?.trim() || '';
  return /^https?:\/\//i.test(candidate) ? candidate : null;
}

export function outletDirectionsUrl(outlet: Pick<Outlet, 'name' | 'address'>): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${outlet.name} ${outlet.address || ''}`)}`;
}

export function resolveOrderItems(
  cartItems: Array<{ id: string; quantity: number }>,
  menuItems: MenuItem[],
): ResolvedOrder {
  const lines: OrderLine[] = [];
  const issues: string[] = [];

  for (const cartItem of cartItems) {
    const source = menuItems.find((m) => m.id === cartItem.id);
    if (!source) {
      issues.push('Salah satu menu sudah tidak tersedia dan dihapus dari pesanan.');
      continue;
    }
    if (source.is_available === false) {
      issues.push(`${displayName(source) || source.name} sedang tidak tersedia dan dihapus dari pesanan.`);
      continue;
    }

    const unitPrice = Math.max(0, Math.floor(Number(source.price) || 0));
    const quantity = Math.max(1, Math.floor(Number(cartItem.quantity) || 0));

    lines.push({
      menuItemId: source.id,
      name: displayName(source) || source.name,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  return { lines, subtotal, totalQty: lines.reduce((sum, l) => sum + l.quantity, 0), issues };
}

export function normalizePhone(raw: string): string {
  let value = (raw || '').replace(/[^\d+]/g, '');
  if (value.startsWith('+')) {
    value = '+' + value.slice(1).replace(/\+/g, '');
  } else {
    value = value.replace(/\+/g, '');
  }
  return value;
}

export function isValidIndonesianPhone(value: string): boolean {
  const digits = (value || '').replace(/\D/g, '');
  const isLocal = digits.startsWith('08');
  const isNational = digits.startsWith('62');
  if (!isLocal && !isNational) return false;
  return digits.length >= 10 && digits.length <= 14;
}

export function todayISODate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function defaultBookingSchedule(now: Date = new Date()): { bookingDate: string; bookingTime: string } {
  const target = new Date(now.getTime() + 30 * 60 * 1000);
  const minutes = target.getMinutes();
  const roundedMin = Math.ceil(minutes / 5) * 5;
  target.setMinutes(roundedMin, 0, 0);

  return {
    bookingDate: todayISODate(target),
    bookingTime: `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`,
  };
}

export function isDateInPast(isoDate: string, now: Date = new Date()): boolean {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return false;
  const selected = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return selected.getTime() < today.getTime();
}

export function formatDateID(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${d} ${months[m - 1]} ${y}`;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutForm | 'items', string>>;

export function validateCheckout(
  form: CheckoutForm,
  order: ResolvedOrder,
  outlets: Outlet[] = [],
  now: Date = new Date(),
): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (order.lines.length === 0) {
    errors.items = 'Keranjang kosong atau semua menu tidak tersedia.';
  }

  const name = form.customerName.trim();
  if (name.length < 2) {
    errors.customerName = 'Nama minimal 2 karakter';
  } else if (name.length > 50) {
    errors.customerName = 'Nama maksimal 50 karakter';
  }

  if (!isValidIndonesianPhone(form.customerPhone)) {
    errors.customerPhone = 'Format tidak valid. Gunakan 08xx atau 628xx (10-14 digit)';
  }

  if (!form.outletSlug) {
    errors.outletSlug = 'Outlet wajib dipilih';
  } else if (outlets.length > 0 && !outlets.some((o) => o.slug === form.outletSlug)) {
    errors.outletSlug = 'Outlet tidak ditemukan atau sedang nonaktif. Silakan pilih ulang.';
  }

  if (!form.deliveryMethod || !DELIVERY_METHODS.includes(form.deliveryMethod as DeliveryMethod)) {
    errors.deliveryMethod = 'Metode pengiriman tidak valid';
  }

  if (!form.bookingDate) {
    errors.bookingDate = 'Tanggal pengambilan wajib diisi';
  } else if (isDateInPast(form.bookingDate, now)) {
    errors.bookingDate = 'Tanggal pengambilan tidak boleh di masa lalu';
  }

  if (!form.bookingTime) {
    errors.bookingTime = 'Jam wajib diisi';
  } else if (!/^\d{2}:\d{2}$/.test(form.bookingTime)) {
    errors.bookingTime = 'Format jam tidak valid';
  } else if (form.bookingDate === todayISODate(now)) {
    const [h, m] = form.bookingTime.split(':').map(Number);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    if (h * 60 + m < nowMinutes) {
      errors.bookingTime = 'Jam pengambilan untuk hari ini tidak boleh di masa lalu';
    }
  }

  return errors;
}

export function formatRupiah(value: number): string {
  return `Rp ${Math.max(0, Math.round(value)).toLocaleString('id-ID')}`;
}

/** Rating 0-5 dari kolom `stars` (5 boolean) + `half_star`, sama seperti kartu menu utama. */
export function ratingFromStars(item: MenuItem): number {
  const stars = Array.isArray(item.stars) ? item.stars : [];
  if (stars.length === 0) return 0;
  const full = stars.filter(Boolean).length;
  return Math.min(5, full + (item.half_star ? 0.5 : 0));
}

export function resolveOutletPhone(outlet: Pick<Outlet, 'phone'> | undefined): string {
  return normalizeOutletPhone(outlet) || ADMIN_WHATSAPP_FALLBACK;
}

export function normalizeOutletPhone(outlet: Pick<Outlet, 'phone'> | undefined): string | null {
  const digits = (outlet?.phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('8')
      ? `62${digits}`
      : digits;
  return normalized.startsWith('62') && normalized.length >= 10 && normalized.length <= 15
    ? normalized
    : null;
}

export function buildWhatsAppMessage(
  order: ResolvedOrder,
  form: CheckoutForm,
  outlet: Outlet | undefined,
): string {
  const menuLines = order.lines
    .map(
      (line) =>
        `• ${line.name} × ${line.quantity}\n  ${formatRupiah(line.unitPrice)} x ${line.quantity} = ${formatRupiah(line.lineTotal)}`,
    )
    .join('\n\n');

  const parts = [
    '🧾 *INVOICE PEMESANAN*',
    '*SVARGA DIMSUM*',
    '━━━━━━━━━━━━━━━━━━━━',
    '*PESANAN*',
    menuLines,
    '━━━━━━━━━━━━━━━━━━━━',
    `*TOTAL (${order.totalQty} item)*`,
    `*${formatRupiah(order.subtotal)}*`,
    '',
    '*DETAIL PEMESAN*',
    `Nama: ${form.customerName.trim() || '-'}`,
    `No. telepon: ${form.customerPhone.trim() || '-'}`,
    `Catatan: ${form.orderNotes.trim() || '-'}`,
    `Pembayaran: ${form.paymentMethod.toUpperCase()} (wajib kirim bukti transfer)`,
    '',
    '*PENGAMBILAN*',
    `Tanggal & jam: ${formatDateID(form.bookingDate)} @ ${form.bookingTime}`,
    `Outlet: *${outlet?.name || '-'}*`,
    `Metode: ${form.deliveryMethod || '-'}`,
    `Alamat outlet: ${outlet?.address || '-'}`,
    '━━━━━━━━━━━━━━━━━━━━',
    'Terima kasih sudah order di Svarga Dimsum🥟',
    'Semoga Suka dengan Produk kami, Mohon bantuan Story di instagram/Whatapps, Karna support dari kalian adalah semangat kami🙌🏻',
  ];

  return parts.join('\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
