import { NextResponse } from 'next/server';
import { getGameClient } from '@/lib/game/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getGameClient();

    const { data, error } = await supabase
      .from('game_daily_winners')
      .select('id, tanggal, nama, voucher_code, waktu_menang')
      .order('waktu_menang', { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ winners: [] });
    }

    return NextResponse.json({ winners: data || [] });
  } catch (error) {
    console.error('Game winners error:', error);
    return NextResponse.json({ winners: [] });
  }
}