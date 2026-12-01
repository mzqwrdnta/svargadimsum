import { Suspense } from 'react';
import { getPublicMenuItems, getPublicSiteSettings, mergeOrderedCategories } from '@/lib/data/public';
import type { SocialLink } from '@/lib/site-settings';
import LinksPageClient from './LinksPageClient';
import LinksSkeleton from './LinksSkeleton';

async function LinksContent() {
  const [settingsObj, menuItems] = await Promise.all([
    getPublicSiteSettings(),
    getPublicMenuItems(false),
  ]);

  const defaultSocialLinks: SocialLink[] = [
    { name: 'Website Utama', icon: 'fa-globe', url: '/', color: '#FF6B35' },
    { name: 'WhatsApp Admin', icon: 'fa-whatsapp', url: 'https://wa.me/6282123149872', color: '#25D366' },
    { name: 'GoFood', icon: 'fa-motorcycle', url: 'https://gofood.co.id/', color: '#EE2737' },
    { name: 'GrabFood', icon: 'fa-motorcycle', url: 'https://food.grab.com/', color: '#00B14F' },
    { name: 'ShopeeFood', icon: 'fa-utensils', url: 'https://shopee.co.id/m/shopeefood', color: '#EE4D2D' },
    { name: 'Lokasi Outlet', icon: 'fa-map-marker-alt', url: '/outlet', color: '#3578E5' },
    { name: 'Instagram', icon: 'fa-instagram', url: 'https://www.instagram.com/svarga.foodies/', color: '#E4405F' },
  ];

  const socialLinks = (settingsObj.social_links as SocialLink[] | undefined) || defaultSocialLinks;
  const availableItems = menuItems.filter((item) => item.is_available !== false);
  const categories = mergeOrderedCategories(settingsObj.menu_categories, availableItems);

  return <LinksPageClient socialLinks={socialLinks} menuItems={availableItems} categories={categories} />;
}

export default function LinksPage() {
  return (
    <Suspense fallback={<LinksSkeleton />}>
      <LinksContent />
    </Suspense>
  );
}
