import { NextResponse } from 'next/server';
import {
  formatClock,
  getClientIp,
  getGameClient,
  getSchedule,
  getSupportedColumns,
  getWibDateKey,
  isGameActive,
  isWithinSchedule,
  parseUserAgent,
  readGameSettings,
  resolveGameConfig,
  validateIdentity,
  whatsappVariants,
} from '@/lib/game/server';

export const dynamic = 'force-dynamic';

const PLAYER_OPTIONAL_COLUMNS = ['kota', 'instagram'] as const;

function fail(message: string, reason: string, status: number) {
  return NextResponse.json({ success: false, message, reason }, { status });
}

export async function POST(request: Request) {
  try {
    const supabase = getGameClient();
    const settings = await readGameSettings(supabase);
    const config = resolveGameConfig(settings);
    const today = getWibDateKey();

    if (!isGameActive(settings)) {
      return fail('Game sedang tidak aktif.', 'closed', 403);
    }

    if (!isWithinSchedule(settings)) {
      const { start, end } = getSchedule(settings);
      return fail(
        `Game hanya aktif jam ${formatClock(start)} - ${formatClock(end)} WIB.`,
        'closed',
        403
      );
    }

    const { count: todayWinners } = await supabase
      .from('game_daily_winners')
      .select('*', { count: 'exact', head: true })
      .eq('tanggal', today);

    if ((todayWinners ?? 0) >= config.maxWinners) {
      return fail(
        `Kuota ${config.maxWinners} pemenang hari ini sudah terpenuhi.`,
        'winner_exists',
        409
      );
    }

    const payload = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!payload) {
      return fail('Permintaan tidak valid.', 'invalid', 400);
    }

    const parsed = validateIdentity(payload);
    if (!parsed.ok) {
      return fail(parsed.message, 'invalid', 400);
    }

    const { nama, whatsapp, kota, instagram } = parsed.identity;
    const variants = whatsappVariants(whatsapp);

    const { count: alreadyPlayed } = await supabase
      .from('game_players')
      .select('*', { count: 'exact', head: true })
      .in('whatsapp', variants)
      .eq('play_date', today);

    if ((alreadyPlayed ?? 0) > 0) {
      return fail(
        'Nomor WhatsApp ini sudah bermain hari ini.',
        'already_played',
        409
      );
    }

    const { count: todayPlayers } = await supabase
      .from('game_players')
      .select('*', { count: 'exact', head: true })
      .eq('play_date', today);

    if ((todayPlayers ?? 0) >= config.maxPlayers) {
      return fail(
        'Kuota pemain hari ini sudah habis. Coba lagi besok!',
        'quota_reached',
        429
      );
    }

    const ip = getClientIp(request);
    if (ip !== 'Unknown') {
      const { count: ipPlays } = await supabase
        .from('game_players')
        .select('*', { count: 'exact', head: true })
        .eq('ip', ip)
        .eq('play_date', today);

      if ((ipPlays ?? 0) >= config.maxPlaysPerIp) {
        return fail(
          'Terlalu banyak percobaan dari perangkat ini. Coba lagi besok!',
          'rate_limited',
          429
        );
      }
    }

    const ua = request.headers.get('user-agent') || '';
    const { browser, os, deviceType } = parseUserAgent(ua);

    const optional = await getSupportedColumns(supabase, 'game_players', PLAYER_OPTIONAL_COLUMNS);

    const { error } = await supabase.from('game_players').insert([
      {
        nama,
        whatsapp,
        ip,
        user_agent: ua,
        browser,
        os,
        device_type: deviceType,
        status: 'playing',
        play_date: today,
        ...(optional.has('kota') ? { kota } : {}),
        ...(optional.has('instagram') ? { instagram } : {}),
      },
    ]);

    if (error) {
      console.error('Error starting game:', error);
      return fail('Gagal memulai game.', 'server_error', 500);
    }

    return NextResponse.json({
      success: true,
      difficulty: config.difficulty,
      timer: config.timer,
      lives: config.lives,
      pairs: config.pairs,
      message: 'Game started',
    });
  } catch (error) {
    console.error('Game start error:', error);
    return fail('Terjadi kesalahan server.', 'server_error', 500);
  }
}