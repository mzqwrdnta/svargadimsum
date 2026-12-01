import type { Metadata } from 'next';
import OutletDirectory from './OutletDirectory';
import { getPublicOutlets } from '@/lib/data/public';

export const metadata: Metadata = {
  title: 'Daftar Outlet',
  description: 'Temukan lokasi cabang Svarga Dimsum terdekat dari tempat Anda. Tersedia di Depok, Bogor, dan sekitarnya.',
};

export default async function OutletListPage() {
  const outlets = await getPublicOutlets();

  return (
    <section className="outlet-page">
      <div className="outlet-page-inner">
        <header className="outlet-intro">
          <div className="outlet-intro-copy">
            <p className="outlet-eyebrow">
              <span className="outlet-eyebrow-dot" aria-hidden="true" />
              OUTLET SVARGA DIMSUM
            </p>
            <h1>
              Dimsum favorit,
              <span> lebih dekat.</span>
            </h1>
            <p className="outlet-intro-description">
              Temukan cabang Svarga Dimsum, cek informasi lokasi, lalu datang
              untuk menikmati dimsum hangat bersama orang tersayang.
            </p>
            <a className="outlet-intro-link" href="#daftar-outlet">
              Jelajahi outlet <i className="fas fa-arrow-down" aria-hidden="true" />
            </a>
          </div>
          <div
            className="outlet-intro-note"
            aria-label={outlets.length > 0 ? `${outlets.length} outlet aktif` : 'Informasi lokasi outlet'}
          >
            <span className="outlet-intro-note-icon" aria-hidden="true">
              <i className="fas fa-location-dot" />
            </span>
            {outlets.length > 0 && <span className="outlet-intro-note-count">{outlets.length}</span>}
            <span className="outlet-intro-note-label">
              {outlets.length > 0 ? 'lokasi untuk dikunjungi' : 'Informasi lokasi cabang'}
            </span>
          </div>
        </header>

        <div className="outlet-section-heading" id="daftar-outlet">
          <div>
            <p className="outlet-section-kicker">PILIH LOKASI</p>
            <h2>Temukan outlet terdekat</h2>
          </div>
          <p>Alamat, jam operasional, dan petunjuk arah tersedia di setiap kartu.</p>
        </div>

        <OutletDirectory outlets={outlets} />
      </div>
    </section>
  );
}
