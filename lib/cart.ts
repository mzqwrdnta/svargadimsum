export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

const STORAGE_KEY = 'dimsumCart';
export const CART_UPDATED_EVENT = 'dimsumCartUpdated';
export const CHECKOUT_REQUEST_EVENT = 'dimsumCheckoutRequested';
export const CART_OPEN_REQUEST_EVENT = 'dimsumCartOpenRequested';

export const MAX_QTY_PER_ITEM = 50;

const EMPTY_CART: CartItem[] = [];

let cache: CartItem[] | null = null;

function isBrowser() {
  return typeof window !== 'undefined';
}

function sanitizeItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const id = typeof r.id === 'string' ? r.id.trim() : '';
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  const price = Number(r.price);
  const quantity = Number(r.quantity);
  const image = typeof r.image === 'string' ? r.image : '';

  if (!id || !name) return null;
  if (!Number.isFinite(price) || price < 0) return null;
  if (!Number.isFinite(quantity)) return null;

  const qty = Math.min(MAX_QTY_PER_ITEM, Math.max(1, Math.floor(quantity)));
  return { id, name, price: Math.floor(price), image, quantity: qty };
}

export function normalizeCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];

  const byId = new Map<string, CartItem>();
  for (const entry of raw) {
    const item = sanitizeItem(entry);
    if (!item) continue;
    const existing = byId.get(item.id);
    if (existing) {
      existing.quantity = Math.min(MAX_QTY_PER_ITEM, existing.quantity + item.quantity);
      if (!existing.image && item.image) existing.image = item.image;
    } else {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values());
}

export function readCart(): CartItem[] {
  if (!isBrowser()) return EMPTY_CART;
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = raw ? normalizeCart(JSON.parse(raw)) : [];
  } catch {
    cache = [];
  }
  return cache;
}

export function writeCart(items: CartItem[]): CartItem[] {
  const normalized = normalizeCart(items);
  cache = normalized;
  if (isBrowser()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      /* storage penuh / diblokir — abaikan, state di memori tetap jalan */
    }
    window.dispatchEvent(new CustomEvent<CartItem[]>(CART_UPDATED_EVENT, { detail: normalized }));
  }
  return normalized;
}

export function clearCart(): CartItem[] {
  return writeCart([]);
}

export function addToCart(
  item: Omit<CartItem, 'quantity'>,
  quantity = 1,
): CartItem[] {
  const current = readCart().map((entry) => ({ ...entry }));
  const addQty = Math.max(1, Math.floor(quantity));
  const existing = current.find((i) => i.id === item.id);
  if (existing) {
    existing.quantity = Math.min(MAX_QTY_PER_ITEM, existing.quantity + addQty);
    if (!existing.image && item.image) existing.image = item.image;
  } else {
    current.push({
      ...item,
      quantity: Math.min(MAX_QTY_PER_ITEM, addQty),
    });
  }
  return writeCart(current);
}

export function setItemQuantity(id: string, quantity: number): CartItem[] {
  const current = readCart();
  const index = current.findIndex((i) => i.id === id);
  if (index === -1) return current;

  if (!Number.isFinite(quantity) || Math.floor(quantity) < 1) {
    return writeCart(current.filter((i) => i.id !== id));
  }

  const next = Math.min(MAX_QTY_PER_ITEM, Math.floor(quantity));
  const updated = [...current];
  updated[index] = { ...updated[index], quantity: next };
  return writeCart(updated);
}

export function incrementItem(id: string): CartItem[] {
  const item = readCart().find((i) => i.id === id);
  return item ? setItemQuantity(id, item.quantity + 1) : readCart();
}

export function decrementItem(id: string): CartItem[] {
  const item = readCart().find((i) => i.id === id);
  return item ? setItemQuantity(id, item.quantity - 1) : readCart();
}

export function removeItem(id: string): CartItem[] {
  return writeCart(readCart().filter((i) => i.id !== id));
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function getCartSubtotal(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

export function subscribeToCart(callback: (items: CartItem[]) => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = (event: Event) => {
    callback(normalizeCart((event as CustomEvent<CartItem[]>).detail));
  };
  const storageHandler = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    try {
      cache = event.newValue ? normalizeCart(JSON.parse(event.newValue)) : [];
    } catch {
      cache = [];
    }
    callback(cache);
  };
  window.addEventListener(CART_UPDATED_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(CART_UPDATED_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}

export interface CheckoutRequest {
  item?: Omit<CartItem, 'quantity'>;
  quantity?: number;
}

export function requestCheckout(detail?: CheckoutRequest): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(CHECKOUT_REQUEST_EVENT, { detail }));
}

export function subscribeToCheckoutRequest(
  callback: (detail: CheckoutRequest | undefined) => void,
): () => void {
  if (!isBrowser()) return () => {};
  const handler = (event: Event) => {
    callback((event as CustomEvent).detail);
  };
  window.addEventListener(CHECKOUT_REQUEST_EVENT, handler);
  return () => window.removeEventListener(CHECKOUT_REQUEST_EVENT, handler);
}

export function requestCartOpen(): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(CART_OPEN_REQUEST_EVENT));
}

export function subscribeToCartOpenRequest(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => callback();
  window.addEventListener(CART_OPEN_REQUEST_EVENT, handler);
  return () => window.removeEventListener(CART_OPEN_REQUEST_EVENT, handler);
}
