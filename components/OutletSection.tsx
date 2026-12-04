import Link from 'next/link';
import { getPublicOutlets } from '@/lib/data/public';
import OutletCard from './OutletCard';
import './OutletSection.css';

export default async function OutletSection() {
  const outlets = await getPublicOutlets();
  const visibleOutlets = outlets.slice(0, 6);

  return (
    <section className="home-outlet-section" id="outlets" aria-labelledby="home-outlet-heading">
      <div className="home-outlet-inner">
        <div className="home-outlet-header">
          <div>
            <p className="home-outlet-kicker">Outlet Kami</p>
            <h2 id="home-outlet-heading">Kunjungi Outlet Svarga Dimsum</h2>
            <p className="home-outlet-subtitle">
              Datang langsung untuk menikmati dimsum hangat dari kukusan, cek jam buka, dan lihat rute terdekat.
            </p>
          </div>

          <div className="home-outlet-header-actions">
            {outlets.length > 0 && (
              <span className="home-outlet-count">
                <i className="fas fa-store" aria-hidden="true" />
                {outlets.length} Lokasi Aktif
              </span>
            )}
            <Link href="/outlet" className="home-outlet-all-btn">
              Lihat Semua Outlet <i className="fas fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {visibleOutlets.length > 0 ? (
          <div className="home-outlet-grid">
            {visibleOutlets.map((outlet) => (
              <OutletCard key={outlet.id || outlet.slug} outlet={outlet} />
            ))}
          </div>
        ) : (
          <div className="home-outlet-empty">
            <p>Informasi lokasi outlet sedang disiapkan. Hubungi kami untuk pemesanan atau lokasi terbaru.</p>
            <Link href="/outlet">
              Buka halaman outlet <i className="fas fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
