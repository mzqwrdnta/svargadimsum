import { NextResponse } from 'next/server';
import {
  formatClock,
  getGameClient,
  getSchedule,
  getWibDateKey,
  isGameActive,
  isWithinSchedule,
  normalizeWhatsapp,
  readGameSettings,
  resolveGameConfig,
  whatsappVariants,
} from '@/lib/game/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const supabase = getGameClient();
    const settings = await readGameSettings(supabase);
    const config = resolveGameConfig(settings);
    const today = getWibDateKey();

    if (!isGameActive(settings)) {
      return NextResponse.json({ status: 'closed', message: 'Game sedang tidak aktif.' });
    }

    if (!isWithinSchedule(settings)) {
      const { start, end } = getSchedule(settings);
      return NextResponse.json({
        status: 'closed',
        message: `Game aktif jam ${formatClock(start)} - ${formatClock(end)} WIB.`,
      });
    }

    const { count: todayWinners } = await supabase
      .from('game_daily_winners')
      .select('*', { count: 'exact', head: true })
      .eq('tanggal', today);

    if ((todayWinners ?? 0) >= config.maxWinners) {
      const { data: winner } = await supabase
        .from('game_daily_winners')
        .select('nama, waktu_menang')
        .eq('tanggal', today)
        .order('waktu_menang', { ascending: true })
        .limit(1)
        .maybeSingle();

      return NextResponse.json({
        status: 'winner_exists',
        winner: winner?.nama || 'Pemenang',
        waktu: winner?.waktu_menang || '',
        message: `Kuota ${config.maxWinners} pemenang hari ini sudah terpenuhi.`,
      });
    }

    const requested = normalizeWhatsapp(new URL(request.url).searchParams.get('wa'));
    if (requested) {
      const { count } = await supabase
        .from('game_players')
        .select('*', { count: 'exact', head: true })
        .in('whatsapp', whatsappVariants(requested))
        .eq('play_date', today);

      if ((count ?? 0) > 0) {
        return NextResponse.json({
          status: 'already_played',
          message: 'Kamu sudah bermain hari ini.',
        });
      }
    }

    const { count: todayPlayers } = await supabase
      .from('game_players')
      .select('*', { count: 'exact', head: true })
      .eq('play_date', today);

    if ((todayPlayers ?? 0) >= config.maxPlayers) {
      return NextResponse.json({
        status: 'closed',
        message: 'Kuota pemain hari ini sudah penuh. Coba lagi besok!',
      });
    }

    return NextResponse.json({
      status: 'open',
      message: 'Game aktif!',
      difficulty: config.difficulty,
      timer: config.timer,
      lives: config.lives,
      pairs: config.pairs,
      maxWinners: config.maxWinners,
      currentWinners: todayWinners ?? 0,
      maxPlayers: config.maxPlayers,
      currentPlayers: todayPlayers ?? 0,
    });
  } catch (error) {
    console.error('Game status error:', error);
    return NextResponse.json({ status: 'closed', message: 'Terjadi kesalahan sistem.' });
  }
}