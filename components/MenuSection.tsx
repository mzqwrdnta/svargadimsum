import MenuSectionClient from './MenuSectionClient';
import { getPublicMenuItems, getPublicSiteSettings, mergeOrderedCategories } from '@/lib/data/public';

export default async function MenuSection({ isDashboard = false }: { isDashboard?: boolean }) {
  const [menuItems, settings] = await Promise.all([
    getPublicMenuItems(isDashboard),
    isDashboard ? Promise.resolve({}) : getPublicSiteSettings(),
  ]);

  const categories = isDashboard
    ? []
    : mergeOrderedCategories((settings as Record<string, unknown>).menu_categories, menuItems);

  return (
    <MenuSectionClient
      isDashboard={isDashboard}
      menuItems={menuItems}
      categories={categories}
    />
  );
}
