'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Outlet } from '@/lib/order';
import { safeImageSrc } from '@/lib/order';

export default function OutletDirectory({ outlets }: { outlets: Outlet[] }) {
  const [search, setSearch] = useState('');
  const normalizedSearch = search.trim().toLocaleLowerCase('id-ID');

  const filteredOutlets = useMemo(() => {
    if (!normalizedSearch) return outlets;

    return outlets.filter((outlet) =>
      [outlet.name, outlet.address, outlet.description]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('id-ID')
        .includes(normalizedSearch),
    );
  }, [normalizedSearch, outlets]);

  if (outlets.length === 0) {
    return (
      <div className="outlet-empty-state">
        <span className="outlet-empty-icon" aria-hidden="true">
          <i className="fas fa-store" />
        </span>
        <h3>Outlet sedang disiapkan</h3>
        <p>Informasi lokasi cabang akan segera tersedia. Silakan kembali lagi nanti.</p>
        <a href="/kontak">
          Hubungi kami <i className="fas fa-arrow-right" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <>
      <div className="outlet-tools">
        <label className="outlet-search">
          <i className="fas fa-magnifying-glass" aria-hidden="true" />
          <span className="sr-only">Cari nama outlet atau alamat</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama outlet atau area..."
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} aria-label="Hapus pencarian">
              <i className="fas fa-xmark" aria-hidden="true" />
            </button>
          )}
        </label>
        <p className="outlet-result-count" aria-live="polite">
          <strong>{filteredOutlets.length}</strong> outlet ditemukan
        </p>
      </div>

      {filteredOutlets.length > 0 ? (
        <div className="outlet-grid">
          {filteredOutlets.map((outlet) => {
            const image = safeImageSrc(outlet.image, '/img/DimsumMentai.jpeg');
            const address = outlet.address?.trim() || 'Alamat belum tersedia';
            const hours = outlet.hours?.trim() || 'Hubungi outlet untuk informasi jam buka';
            const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${outlet.name} ${outlet.address || ''}`)}`;

            return (
              <article className="outlet-card" key={outlet.id || outlet.slug}>
                <Link
                  className="outlet-card-image-link"
                  href={`/outlet/${encodeURIComponent(outlet.slug.trim())}`}
                  aria-label={`Lihat detail ${outlet.name}`}
                >
                  <img className="outlet-card-image" src={image} alt="" loading="lazy" decoding="async" />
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
                    <span className="outlet-card-arrow" aria-hidden="true">
                      <i className="fas fa-arrow-up-right-from-square" />
                    </span>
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
                    <Link
                      className="outlet-button outlet-button-primary"
                      href={`/outlet/${encodeURIComponent(outlet.slug.trim())}`}
                    >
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
          })}
        </div>
      ) : (
        <div className="outlet-empty-state outlet-search-empty">
          <span className="outlet-empty-icon" aria-hidden="true">
            <i className="fas fa-magnifying-glass" />
          </span>
          <h3>Lokasi belum ditemukan</h3>
          <p>Coba kata kunci lain, seperti nama cabang atau area.</p>
          <button type="button" onClick={() => setSearch('')}>Tampilkan semua outlet</button>
        </div>
      )}
    </>
  );
}
