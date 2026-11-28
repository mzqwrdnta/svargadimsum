import 'server-only';

import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { MenuItem, Outlet } from '@/lib/order';

export const DEFAULT_MENU_CATEGORIES = [
  'Mentai',
  'Tartar',
  'Cheese Mayo',
  'Mix',
  'Original',
];

function getPublicClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function safeCachedQuery<T>(
  fn: () => Promise<T>,
  keyParts: string[],
  tags: string[],
  fallback: T,
  revalidate = 60,
): Promise<T> {
  const cached = unstable_cache(fn, keyParts, { tags, revalidate });
  try {
    return await cached();
  } catch (err) {
    console.warn(`[public-data] ${keyParts.join('/')} fallback:`, err instanceof Error ? err.message : err);
    return fallback;
  }
}

export const getPublicHeroSlides = cache(async () => {
  const defaultSlides = [
    { image: '/img/dimsum_ori.png', product_name: 'Dimsum Ori' },
    { image: '/img/Dumpling.png', product_name: 'Dumpling Ayam' },
    { image: '/img/dimsum_mentai.png', product_name: 'Dimsum Mentai' },
  ];

  const rows = await safeCachedQuery(
    async () => {
      const client = getPublicClient();
      if (!client) return [];
      const { data, error } = await client
        .from('hero_slides')
        .select('id, image, product_name, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    ['public-hero-slides'],
    ['hero'],
    [],
  );

  return rows.length > 0 ? rows : defaultSlides;
});

export const getPublicMenuItems = cache(async (onlyBestSeller = false): Promise<MenuItem[]> => {
  return safeCachedQuery(
    async () => {
      const client = getPublicClient();
      if (!client) return [];
      let query = client
        .from('menu_items')
        .select('id, name, category, price, image, description, is_best_seller, is_available, sort_order, stars, half_star, reviews')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (onlyBestSeller) {
        query = query.eq('is_best_seller', true).neq('is_available', false);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data as MenuItem[]) ?? [];
    },
    ['public-menu-items', onlyBestSeller ? 'best' : 'all'],
    ['menu'],
    [],
  );
});

export const getPublicOutlets = cache(async (): Promise<Outlet[]> => {
  return safeCachedQuery(
    async () => {
      const client = getPublicClient();
      if (!client) return [];
      const { data, error } = await client
        .from('outlets')
        .select('id, slug, name, address, hours, phone, map_url, image, description, is_active, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data as Outlet[]) ?? [];
    },
    ['public-outlets'],
    ['outlets'],
    [],
  );
});

export const getPublicSiteSettings = cache(async (): Promise<Record<string, unknown>> => {
  return safeCachedQuery(
    async () => {
      const client = getPublicClient();
      if (!client) return {};
      const { data, error } = await client
        .from('site_settings')
        .select('key, value');
      if (error) throw error;

      return (data ?? []).reduce<Record<string, unknown>>((acc, row) => {
        acc[row.key] = row.value;
        return acc;
      }, {});
    },
    ['public-site-settings'],
    ['settings'],
    {},
  );
});

export const getPublicReviews = cache(async () => {
  return safeCachedQuery(
    async () => {
      const client = getPublicClient();
      if (!client) return [];
      const { data, error } = await client
        .from('reviews')
        .select('id, visitor_name, rating, comment, created_at')
        .eq('is_visible', true)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
    ['public-reviews'],
    ['reviews'],
    [],
  );
});

export const getPublicTestimonials = cache(async () => {
  const defaultTestimonials = [
    { name: '@rina_kuliner', rating: '★★★★★', text: '"Pelayanan cepat dan ramah, rasanya otentik! Sangat direkomendasikan untuk pecinta dimsum."' },
    { name: '@dimas_foodie', rating: '★★★★★', text: '"Dimsum kejunya lumer dan juicy banget! Pasti bakal pesen lagi buat acara keluarga minggu depan."' },
    { name: '@sari_momlife', rating: '★★★★★', text: '"Cocok buat bekal anak-anak, pasti habis. Pilihan sehat dan praktis yang selalu ditunggu-tunggu."' },
    { name: '@andi_jkt', rating: '★★★★', text: '"Pengiriman cepat, packing sangat rapi dan aman. Dimsum masih hangat saat sampai. Recommended!"' },
  ];

  const rows = await safeCachedQuery(
    async () => {
      const client = getPublicClient();
      if (!client) return [];
      const { data, error } = await client
        .from('testimonials')
        .select('id, name, rating, text, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    ['public-testimonials'],
    ['reviews'],
    [],
  );

  return rows.length > 0 ? rows : defaultTestimonials;
});

export function mergeOrderedCategories(
  settingsCategories: unknown,
  menuItems: Array<{ category?: string | null }>,
): string[] {
  const configured = Array.isArray(settingsCategories)
    ? settingsCategories.map((c) => String(c || '').trim()).filter(Boolean)
    : [];

  const fromItems = menuItems
    .map((m) => (m.category || '').trim())
    .filter(Boolean);

  const merged = new Set<string>(configured.length > 0 ? configured : DEFAULT_MENU_CATEGORIES);
  for (const cat of fromItems) {
    merged.add(cat);
  }
  return Array.from(merged);
}
