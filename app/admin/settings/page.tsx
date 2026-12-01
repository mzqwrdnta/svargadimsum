import { createClient } from '@/utils/supabase/server';
import { revalidatePath, updateTag } from 'next/cache';
import { adminStyles } from '../styles';
import type { SocialLink } from '@/lib/site-settings';
import SettingsClient from './SettingsClient';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from('site_settings').select('*');

  const settingsObj = (settings || []).reduce<Record<string, unknown>>((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {});

  const defaultSocialLinks: SocialLink[] = [
    { name: 'WhatsApp Admin', icon: 'fa-whatsapp', url: 'https://wa.me/6282123149872', color: '#25D366' },
    { name: 'GoFood', icon: 'fa-motorcycle', url: 'https://gofood.co.id/', color: '#EE2737' },
    { name: 'GrabFood', icon: 'fa-motorcycle', url: 'https://food.grab.com/', color: '#00B14F' },
    { name: 'ShopeeFood', icon: 'fa-utensils', url: 'https://shopee.co.id/m/shopeefood', color: '#EE4D2D' },
    { name: 'Instagram', icon: 'fa-instagram', url: 'https://www.instagram.com/svarga.foodies/', color: '#E4405F' },
    { name: 'Lokasi Outlet', icon: 'fa-map-marker-alt', url: '/outlet', color: '#3578E5' },
  ];

  const socialLinks = (settingsObj.social_links as SocialLink[] | undefined) || defaultSocialLinks;
  const contactInfo = (settingsObj.contact_info as { address: string; phone: string; email: string } | undefined) || {
    address: 'Jl. Raya Abdul Gani No.2 Blok B, Depok',
    phone: '+62 852-1396-3005',
    email: 'hello@svargadimsum.com',
  };
  const promoImage = (settingsObj.promo_image as string | undefined) || '/img/poster.jpg';

  async function saveSettings(payload: {
    promoImage: string;
    contactInfo: { address: string; phone: string; email: string };
    socialLinks: SocialLink[];
  }) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('site_settings').upsert(
      [
        { key: 'social_links', value: payload.socialLinks },
        { key: 'contact_info', value: payload.contactInfo },
        { key: 'promo_image', value: payload.promoImage },
      ],
      { onConflict: 'key' },
    );

    if (error) return { ok: false, error: error.message };

    updateTag('settings');
    revalidatePath('/admin/settings');
    revalidatePath('/');
    revalidatePath('/link');
    revalidatePath('/kontak');
    revalidatePath('/game');
    return { ok: true };
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Site Settings</h1>
            <p className="admin-page-subtitle">Kelola gambar promo, informasi kontak, dan tautan sosial media secara fleksibel</p>
          </div>
        </div>

        <SettingsClient
          initialPromoImage={promoImage}
          initialContactInfo={contactInfo}
          initialSocialLinks={socialLinks}
          saveSettings={saveSettings}
        />
      </div>
    </>
  );
}
