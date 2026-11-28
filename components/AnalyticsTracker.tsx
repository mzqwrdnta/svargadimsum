'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;

    const sendAnalytics = () => {
      try {
        const generateId = () =>
          Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

        let visitorId = localStorage.getItem('svarga_visitor_id');
        if (!visitorId) {
          visitorId = generateId();
          localStorage.setItem('svarga_visitor_id', visitorId);
        }

        let sessionId = sessionStorage.getItem('svarga_session_id');
        if (!sessionId) {
          sessionId = generateId();
          sessionStorage.setItem('svarga_session_id', sessionId);
        }

        const ua = navigator.userAgent;
        const deviceType = /(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)
          ? 'tablet'
          : /Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)
            ? 'mobile'
            : 'desktop';

        const payload = {
          page_path: pathname,
          referrer: document.referrer,
          visitor_id: visitorId,
          session_id: sessionId,
          user_agent: ua,
          device_type: deviceType,
          screen_width: window.innerWidth,
          screen_height: window.innerHeight,
        };

        void fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Ignore analytics storage errors
      }
    };

    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(sendAnalytics, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timer = window.setTimeout(sendAnalytics, 1200);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
