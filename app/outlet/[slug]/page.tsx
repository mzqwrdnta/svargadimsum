import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicOutlets } from '@/lib/data/public';
import { resolveOutletPhone, safeImageSrc } from '@/lib/order';

export const dynamicParams = true;

function findOutletBySlug(outlets: Awaited<ReturnType<typeof getPublicOutlets>>, slug: string) {
  const normalizedSlug = slug.trim().toLowerCase();
  return outlets.find((outlet) => outlet.slug.trim().toLowerCase() === normalizedSlug);
}

export async function generateStaticParams() {
  const outlets = await getPublicOutlets();
  return outlets.map((outlet) => ({
    slug: outlet.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const outlet = findOutletBySlug(await getPublicOutlets(), slug);

  if (!outlet) {
    return { title: 'Outlet Tidak Ditemukan' };
  }

  return {
    title: outlet.name,
    description: `${outlet.description || outlet.name} Berlokasi di ${outlet.address || 'lokasi Svarga Dimsum'}.`,
    keywords: [
      `dimsum ${outlet.slug}`,
      `dimsum dekat ${outlet.name}`,
      `svarga dimsum ${outlet.slug}`,
      'dimsum premium',
      'outlet dimsum svarga',
    ],
    openGraph: {
      title: `${outlet.name} | Svarga Dimsum`,
      description: outlet.description || `${outlet.name} - ${outlet.address || 'Svarga Dimsum'}`,
      images: [safeImageSrc(outlet.image, '/img/DimsumMentai.jpeg')],
    },
  };
}

export default async function OutletDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const outlet = findOutletBySlug(await getPublicOutlets(), slug);

  if (!outlet) {
    notFound();
  }

  const outletImg = safeImageSrc(outlet.image, '/img/DimsumMentai.jpeg');
  const waPhone = resolveOutletPhone(outlet);
  const address = outlet.address?.trim() || 'Alamat belum tersedia';
  const hours = outlet.hours?.trim() || 'Hubungi outlet untuk informasi jam buka';
  const phone = outlet.phone?.trim() || 'Tanya melalui WhatsApp';
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${outlet.name} ${outlet.address || ''}`)}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: outlet.name,
    description: outlet.description,
    image: outletImg.startsWith('http') ? outletImg : `https://svargadimsum.com${outletImg}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: outlet.address,
      addressLocality: outlet.slug,
      addressRegion: 'Jawa Barat',
      addressCountry: 'ID',
    },
    telephone: outlet.phone,
    url: `https://svargadimsum.com/outlet/${outlet.slug}`,
    menu: 'https://svargadimsum.com/menu',
    servesCuisine: 'Dimsum, Asian',
    priceRange: '$$',
  };

  return (
    <section className="outlet-page outlet-detail-page">
      <div className="outlet-page-inner">
        <Link href="/outlet" className="outlet-breadcrumb">
          <i className="fas fa-arrow-left" aria-hidden="true" />
          Semua outlet
        </Link>

        <article className="outlet-detail-card">
          <div className="outlet-detail-grid">
            <div className="outlet-detail-image-wrap">
              <img
                className="outlet-detail-image"
                src={outletImg}
                alt={`Suasana atau produk di ${outlet.name}`}
                decoding="async"
              />
              <span className="outlet-detail-image-label">
                <i className="fas fa-location-dot" aria-hidden="true" />
                Svarga Dimsum
              </span>
            </div>

            <div className="outlet-detail-content">
              <span className="outlet-detail-eyebrow">
                <i className="fas fa-store" aria-hidden="true" />
                Informasi outlet
              </span>
              <h1>{outlet.name}</h1>
              <p className="outlet-detail-description">
                {outlet.description || `Kunjungi ${outlet.name} dan nikmati sajian Svarga Dimsum favoritmu.`}
              </p>

              <div className="outlet-detail-info">
                <div className="outlet-detail-info-item">
                  <span className="outlet-detail-info-icon" aria-hidden="true">
                    <i className="fas fa-map-marker-alt" />
                  </span>
                  <div>
                    <strong>Alamat lengkap</strong>
                    <span>{address}</span>
                  </div>
                </div>
                <div className="outlet-detail-info-item">
                  <span className="outlet-detail-info-icon" aria-hidden="true">
                    <i className="fas fa-clock" />
                  </span>
                  <div>
                    <strong>Jam operasional</strong>
                    <span>{hours}</span>
                  </div>
                </div>
                <div className="outlet-detail-info-item">
                  <span className="outlet-detail-info-icon" aria-hidden="true">
                    <i className="fas fa-phone-alt" />
                  </span>
                  <div>
                    <strong>Telepon / WhatsApp</strong>
                    <span>{phone}</span>
                  </div>
                </div>
              </div>

              <div className="outlet-detail-actions">
                <a
                  className="outlet-button outlet-button-primary"
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Buka rute di Google Maps"
                >
                  <i className="fas fa-diamond-turn-right" aria-hidden="true" />
                  Petunjuk arah
                </a>
                <a
                  className="outlet-button outlet-button-quiet"
                  href={`https://wa.me/${waPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="fab fa-whatsapp" aria-hidden="true" />
                  Hubungi outlet
                </a>
              </div>
            </div>
          </div>

          {outlet.map_url && (
            <div className="outlet-map">
              <iframe
                src={outlet.map_url}
                title={`Peta lokasi ${outlet.name}`}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </article>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </section>
  );
}
