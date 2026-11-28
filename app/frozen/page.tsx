import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublicSiteSettings } from '@/lib/data/public';
import { getFrozenDisplay } from '@/lib/frozen';
import './frozen.css';

export const metadata: Metadata = {
  title: 'Svarga Dimsum Frozen',
  description: 'Informasi Svarga Dimsum Frozen kemasan praktis siap kukus di rumah.',
};

export default async function FrozenPage() {
  const settingsObj = await getPublicSiteSettings();
  const { config, waHref } = getFrozenDisplay(settingsObj);

  return (
    <section className="frozen-page">
      <h1 className="sr-only">{config.title}</h1>
      <div className="frozen-shell">
        <Link href="/" className="frozen-back">
          <i className="fas fa-arrow-left" aria-hidden="true"></i>
          Kembali ke Beranda
        </Link>

        <div className="frozen-hero-card">
          <div className="frozen-icon-orb" aria-hidden="true">
            <i className={config.comingSoon ? 'fas fa-snowflake' : 'fas fa-box-open'}></i>
          </div>

          <div className="frozen-badges">
            <span className={`frozen-pill-status ${config.comingSoon ? '' : 'is-live'}`}>
              <i className={config.comingSoon ? 'fas fa-hourglass-half' : 'fas fa-check-circle'} aria-hidden="true"></i>
              {config.badgeText}
            </span>
            {config.launchEstimate && (
              <span className="frozen-pill-estimate">
                <i className="fas fa-calendar-alt" aria-hidden="true"></i>
                {config.launchEstimate}
              </span>
            )}
          </div>

          <h2 className="frozen-title">{config.title}</h2>
          <p className="frozen-subtitle">{config.subtitle}</p>

          <div className="frozen-cta-row">
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="frozen-btn-wa">
              <i className="fab fa-whatsapp" aria-hidden="true"></i>
              {config.comingSoon ? 'Kabari Saya via WhatsApp' : 'Pesan Dimsum Frozen'}
            </a>
            <Link href="/menu" className="frozen-btn-menu">
              <i className="fas fa-utensils" aria-hidden="true"></i>
              Lihat Menu Siap Saji
            </Link>
          </div>

          {config.features.length > 0 && (
            <div className="frozen-features">
              {config.features.map((feat, idx) => (
                <div key={idx} className="frozen-feature-item">
                  <span className="frozen-feature-icon" aria-hidden="true">
                    <i className="fas fa-snowflake"></i>
                  </span>
                  <p>{feat}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
