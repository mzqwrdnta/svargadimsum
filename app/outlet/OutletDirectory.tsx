'use client';

import { useMemo, useState } from 'react';
import type { Outlet } from '@/lib/order';
import OutletCard from '@/components/OutletCard';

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
          {filteredOutlets.map((outlet) => (
            <OutletCard key={outlet.id || outlet.slug} outlet={outlet} />
          ))}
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
