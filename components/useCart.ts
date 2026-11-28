'use client';

import { useSyncExternalStore } from 'react';
import { CartItem, readCart, subscribeToCart } from '@/lib/cart';

const SERVER_CART: CartItem[] = [];

/**
 * Sumber tunggal untuk isi keranjang di seluruh aplikasi.
 * Menghilangkan duplikasi state antar komponen (CartSidebar / OrderCheckoutModal)
 * sehingga total, badge, dan isi pesan WhatsApp tidak pernah berbeda.
 */
export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribeToCart, readCart, () => SERVER_CART);
}