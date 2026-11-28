import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
      return NextResponse.json({ success: false }, { status: 200 });
    }

    const data = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data || typeof data.page_path !== 'string' || !data.visitor_id || !data.session_id) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const supabase = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'Unknown';

    const ua = String(data.user_agent || request.headers.get('user-agent') || '').slice(0, 500);
    let browser = 'Unknown';
    if (ua.includes('Edg')) browser = 'Edge';
    else if (ua.includes('Chrome')) browser = 'Chrome';
    else if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Safari')) browser = 'Safari';

    let os = 'Unknown';
    if (ua.includes('Win')) os = 'Windows';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
    else if (ua.includes('Mac')) os = 'MacOS';
    else if (ua.includes('Linux')) os = 'Linux';

    const insertData = {
      page_path: String(data.page_path).slice(0, 200),
      referrer: typeof data.referrer === 'string' ? data.referrer.slice(0, 500) : '',
      visitor_id: String(data.visitor_id).slice(0, 64),
      session_id: String(data.session_id).slice(0, 64),
      user_agent: ua,
      device_type: ['desktop', 'mobile', 'tablet'].includes(String(data.device_type))
        ? String(data.device_type)
        : 'desktop',
      screen_width: Number.isFinite(Number(data.screen_width)) ? Math.round(Number(data.screen_width)) : null,
      screen_height: Number.isFinite(Number(data.screen_height)) ? Math.round(Number(data.screen_height)) : null,
      ip_address: ip,
      browser,
      os,
    };

    const { error } = await supabase.from('page_views').insert([insertData]);

    if (error) {
      console.warn('Analytics insert warning:', error.message);
      return NextResponse.json({ success: false }, { status: 200 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.warn('Analytics error:', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
