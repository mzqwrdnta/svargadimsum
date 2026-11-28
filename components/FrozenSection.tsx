import Link from 'next/link';
import { getPublicSiteSettings } from '@/lib/data/public';
import { getFrozenDisplay } from '@/lib/frozen';
import './FrozenSection.css';

export default async function FrozenSection() {
  const settingsObj = await getPublicSiteSettings();
  const { config, waHref } = getFrozenDisplay(settingsObj);

  return (
    <section className="frozen-home-section" id="frozen">
      <div className="frozen-home-card">
        <div className="frozen-home-copy">
          <div className="frozen-home-badges">
            <span className="frozen-home-eyebrow">{config.navLabel || 'Frozen'}</span>
            <span className={`frozen-home-pill ${config.comingSoon ? '' : 'is-live'}`}>
              <i
                className={config.comingSoon ? 'fas fa-hourglass-half' : 'fas fa-check-circle'}
                aria-hidden="true"
              ></i>
              {config.badgeText}
            </span>
            {config.launchEstimate && (
              <span className="frozen-home-estimate">
                <i className="fas fa-calendar-alt" aria-hidden="true"></i>
                {config.launchEstimate}
              </span>
            )}
          </div>

          <h2>{config.title}</h2>
          <p>{config.subtitle}</p>

          <div className="frozen-home-actions">
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="frozen-home-btn-wa">
              <i className="fab fa-whatsapp" aria-hidden="true"></i>
              {config.comingSoon ? 'Kabari Saya via WhatsApp' : 'Pesan Dimsum Frozen'}
            </a>
            <Link href="/frozen" className="frozen-home-btn-detail">
              Info Selengkapnya <i className="fas fa-arrow-right" aria-hidden="true"></i>
            </Link>
          </div>
        </div>

        <div className="frozen-home-panel">
          <div className="frozen-home-orb" aria-hidden="true">
            <i className={config.comingSoon ? 'fas fa-snowflake' : 'fas fa-box-open'}></i>
          </div>
          {config.features.length > 0 && (
            <ul className="frozen-home-features">
              {config.features.slice(0, 3).map((feat, idx) => (
                <li key={idx}>
                  <i className="fas fa-snowflake" aria-hidden="true"></i>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
