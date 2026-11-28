import { NextResponse } from 'next/server';
import { getGameClient, getWibDateKey } from '@/lib/game/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getGameClient();
    const today = getWibDateKey();

    const { data, error } = await supabase
      .from('game_daily_winners')
      .select('nama, waktu_menang, voucher_code')
      .eq('tanggal', today)
      .order('waktu_menang', { ascending: true });

    if (error || !data || data.length === 0) {
      return NextResponse.json({ winners: [], count: 0 });
    }

    return NextResponse.json({ winners: data, count: data.length });
  } catch (error) {
    console.error('Game winner error:', error);
    return NextResponse.json({ winners: [], count: 0 });
  }
}