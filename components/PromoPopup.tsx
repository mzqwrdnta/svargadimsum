import PromoPopupClient from './PromoPopupClient';
import { getPublicSiteSettings } from '@/lib/data/public';

export default async function PromoPopup() {
  const settings = await getPublicSiteSettings();
  const imageUrl = (typeof settings.promo_image === 'string' && settings.promo_image) || '/img/poster.jpg';

  return <PromoPopupClient imageUrl={imageUrl} />;
}
