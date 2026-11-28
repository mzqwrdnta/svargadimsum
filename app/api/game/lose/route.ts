import { NextResponse } from 'next/server';
import {
  getGameClient,
  getWibDateKey,
  normalizeWhatsapp,
  whatsappVariants,
} from '@/lib/game/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const whatsapp = normalizeWhatsapp(payload?.whatsapp);
    if (!whatsapp) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const supabase = getGameClient();
    const today = getWibDateKey();

    await supabase
      .from('game_players')
      .update({ status: 'lost' })
      .in('whatsapp', whatsappVariants(whatsapp))
      .eq('play_date', today)
      .eq('status', 'playing');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.warn('Game lose error:', error);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
