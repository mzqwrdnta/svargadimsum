'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import './Preloader.css';

const PRELOADER_SESSION_KEY = 'svarga_preloader_seen';

export default function Preloader() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<'idle' | 'visible' | 'hiding' | 'gone'>('idle');

  useEffect(() => {
    if (pathname !== '/') return;

    try {
      if (window.sessionStorage.getItem(PRELOADER_SESSION_KEY)) return;
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
    } catch {
      return;
    }

    let hideTimer: number | null = null;
    const showTimer = window.setTimeout(() => setPhase('visible'), 0);
    const splashTimer = window.setTimeout(() => {
      setPhase('hiding');
      hideTimer = window.setTimeout(() => setPhase('gone'), 320);
    }, 620);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(splashTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [pathname]);

  if (pathname !== '/' || phase === 'gone' || phase === 'idle') return null;

  return (
    <div
      className={`modern-preloader ${phase === 'hiding' ? 'is-hiding' : ''}`}
      onClick={() => setPhase('gone')}
      role="presentation"
    >
      <div className="preloader-logo-wrap">
        <div className="preloader-glow"></div>
        <div className="preloader-logo">
          <img src="/logo-loading.svg" alt="Svarga Dimsum" />
        </div>
      </div>
      <div className="preloader-brand">
        SVARGA<span>DIMSUM</span>
      </div>
      <div className="loading-bar-wrap">
        <div className="loading-bar-fill"></div>
      </div>
    </div>
  );
}
