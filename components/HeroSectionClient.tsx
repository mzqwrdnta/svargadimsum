'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { isRemoteUrl, safeImageSrc } from '@/lib/order';
import './HeroSection.css';

interface HeroSlide {
  image: string;
  product_name: string;
}

export default function HeroSectionClient({ slides }: { slides: HeroSlide[] }) {
  const safeSlides = slides.length > 0 ? slides : [{ image: '/img/dimsum_ori.png', product_name: 'Dimsum Ori' }];
  const [index, setIndex] = useState(0);
  const [isSwitching, setIsSwitching] = useState(false);
  const switchTimerRef = useRef<number | null>(null);
  const mainImgRef = useRef<HTMLImageElement>(null);

  const scrollToOrder = () => {
    const el = document.getElementById('menu');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const changeImage = useCallback(
    (nextIdx: number) => {
      if (nextIdx === index || safeSlides.length <= 1) return;
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
      setIsSwitching(true);
      switchTimerRef.current = window.setTimeout(() => {
        setIndex(nextIdx);
        setIsSwitching(false);
      }, 220);
    },
    [index, safeSlides.length],
  );

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (safeSlides.length <= 1) return;
    const interval = window.setInterval(() => {
      changeImage((index + 1) % safeSlides.length);
    }, 6000);
    return () => window.clearInterval(interval);
  }, [index, safeSlides.length, changeImage]);

  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const deg = Math.min(25, window.scrollY * 0.08);
        mainImgRef.current?.style.setProperty('--hero-rot', `${deg}deg`);
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const activeSlide = safeSlides[index] || safeSlides[0];
  const mainSrc = safeImageSrc(activeSlide.image, '/img/dimsum_ori.png');

  return (
    <section className="hero-modern" id="home">
      <div className="hero-modern-container">
        <div className="hero-modern-content">
          <div className="hero-badge-new">🥟 Pilihan Terbaik Anda</div>
          <h1>
            Kelezatan Otentik
            <br />
            <span>Svarga Dimsum</span>
          </h1>
          <p>
            Rasakan pengalaman menyantap dimsum premium dengan bahan pilihan berkualitas. Setiap gigitan adalah cerita
            kenikmatan yang tak terlupakan.
          </p>

          <div className="hero-cta-group">
            <button type="button" className="btn-modern-hero" onClick={scrollToOrder}>
              Pesan Sekarang <i className="fas fa-shopping-bag" aria-hidden="true"></i>
            </button>
            <Link href="/game" className="btn-modern-hero btn-secondary-hero">
              Cek Promo Game <i className="fas fa-gamepad" aria-hidden="true"></i>
            </Link>
          </div>

          <div className="hero-trust-indicators">
            <div className="trust-item">
              <i className="fas fa-star" aria-hidden="true"></i>
              <span>4.9/5 Rating Kepuasan</span>
            </div>
            <div className="trust-item">
              <i className="fas fa-check-circle" aria-hidden="true"></i>
              <span>100% Bahan Alami</span>
            </div>
            <div className="trust-item">
              <i className="fas fa-truck" aria-hidden="true"></i>
              <span>Pengiriman Cepat</span>
            </div>
          </div>
        </div>

        <div className="hero-modern-visual">
          <div className="hero-image-wrapper">
            <div className="hero-circle-bg" aria-hidden="true"></div>
            <img
              ref={mainImgRef}
              src={mainSrc}
              alt={activeSlide.product_name || 'Svarga Dimsum'}
              fetchPriority="high"
              decoding="async"
              className={`hero-main-img ${isSwitching ? 'is-switching' : ''}`}
            />
            <div className="hero-product-label" id="product-name">
              {activeSlide.product_name}
            </div>
          </div>

          {safeSlides.length > 1 && (
            <div className="hero-thumbs-modern">
              {safeSlides.map((slide, i) => {
                const thumbSrc = safeImageSrc(slide.image, '/img/dimsum_ori.png');
                return (
                  <button
                    key={`${slide.product_name}-${i}`}
                    type="button"
                    className={`hero-thumb-item ${i === index ? 'active' : ''}`}
                    onClick={() => changeImage(i)}
                    aria-label={`Tampilkan ${slide.product_name}`}
                  >
                    <img
                      src={thumbSrc}
                      alt={slide.product_name || `Dimsum ${i + 1}`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      data-remote={isRemoteUrl(thumbSrc) ? '1' : '0'}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
