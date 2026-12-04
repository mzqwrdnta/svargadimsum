import Link from 'next/link';
import type { Outlet } from '@/lib/order';
import { outletDirectionsUrl, outletUrlSlug, safeImageSrc } from '@/lib/order';
import './OutletCard.css';

export default function OutletCard({ outlet }: { outlet: Outlet }) {
  const detailHref = `/outlet/${outletUrlSlug(outlet)}`;
  const image = safeImageSrc(outlet.image, '/img/DimsumMentai.jpeg');
  const address = outlet.address?.trim() || 'Alamat belum tersedia';
  const hours = outlet.hours?.trim() || 'Hubungi outlet untuk informasi jam buka';
  const directionsUrl = outletDirectionsUrl(outlet);

  return (
    <article className="outlet-card">
      <Link
        className="outlet-card-image-link"
        href={detailHref}
        aria-label={`Lihat detail ${outlet.name}`}
      >
        <img className="outlet-card-image" src={image} alt={outlet.name} loading="lazy" decoding="async" />
        <span className="outlet-card-image-badge">
          <i className="fas fa-location-dot" aria-hidden="true" />
          Svarga Dimsum
        </span>
      </Link>

      <div className="outlet-card-content">
        <div className="outlet-card-heading">
          <div>
            <p className="outlet-card-kicker">CABANG SVARGA</p>
            <h3>{outlet.name}</h3>
          </div>
          <Link
            className="outlet-card-arrow"
            href={detailHref}
            aria-label={`Buka halaman ${outlet.name}`}
          >
            <i className="fas fa-arrow-up-right-from-square" aria-hidden="true" />
          </Link>
        </div>
        {outlet.description && <p className="outlet-card-description">{outlet.description}</p>}

        <div className="outlet-card-details">
          <div className="outlet-card-detail">
            <span className="outlet-detail-icon" aria-hidden="true">
              <i className="fas fa-map-marker-alt" />
            </span>
            <div>
              <span className="outlet-detail-label">Alamat</span>
              <span className="outlet-detail-value">{address}</span>
            </div>
          </div>
          <div className="outlet-card-detail">
            <span className="outlet-detail-icon" aria-hidden="true">
              <i className="fas fa-clock" />
            </span>
            <div>
              <span className="outlet-detail-label">Jam operasional</span>
              <span className="outlet-detail-value">{hours}</span>
            </div>
          </div>
        </div>

        <div className="outlet-card-actions">
          <Link className="outlet-button outlet-button-primary" href={detailHref}>
            Lihat detail <i className="fas fa-arrow-right" aria-hidden="true" />
          </Link>
          <a
            className="outlet-button outlet-button-quiet"
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Lihat ${outlet.name} di Google Maps`}
          >
            <i className="fas fa-diamond-turn-right" aria-hidden="true" />
            Peta
          </a>
        </div>
      </div>
    </article>
  );
}
