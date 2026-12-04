import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
import { outletUrlSlug } from '@/lib/order';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://svargadimsum.com';
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data: outlets } = await supabase.from('outlets').select('id, slug, name').eq('is_active', true);

  const outletRoutes = (outlets || []).map((outlet) => ({
    url: `${baseUrl}/outlet/${outletUrlSlug(outlet)}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const routes = [
    '',
    '/menu',
    '/outlet',
    '/tentang',
    '/kontak',
    '/testimoni',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.9,
  }));

  return [...routes, ...outletRoutes];
}
