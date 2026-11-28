import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicMenuItems, getPublicOutlets } from '@/lib/data/public';
import MenuDetailClient from './MenuDetailClient';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const menuItems = await getPublicMenuItems(false);
  const item = menuItems.find((m) => m.id === id);

  if (!item) return { title: 'Menu Tidak Ditemukan' };

  return {
    title: `${item.name} | Svarga Dimsum`,
    description:
      item.description ||
      `Pesan ${item.name} dari Svarga Dimsum. Harga ${Number(item.price).toLocaleString('id-ID')} per porsi. Pesan langsung lewat WhatsApp.`,
    openGraph: {
      title: `${item.name} | Svarga Dimsum`,
      description: item.description || undefined,
      images: item.image ? [item.image] : undefined,
    },
    robots: { index: false, follow: true },
  };
}

export default async function MenuDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [menuItems, outlets] = await Promise.all([
    getPublicMenuItems(false),
    getPublicOutlets(),
  ]);

  const item = menuItems.find((m) => m.id === id);
  if (!item || item.is_available === false) notFound();

  const related = menuItems
    .filter((m) => m.category === item.category && m.is_available !== false && m.id !== item.id)
    .slice(0, 6);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.name,
    description: item.description || undefined,
    image: item.image || undefined,
    category: item.category,
    offers: {
      '@type': 'Offer',
      price: item.price,
      priceCurrency: 'IDR',
      availability: 'https://schema.org/InStock',
      url: `https://svargadimsum.com/menu/${item.id}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MenuDetailClient item={item} related={related} outlets={outlets} />
    </>
  );
}
