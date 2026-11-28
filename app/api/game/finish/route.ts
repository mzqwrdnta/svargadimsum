import { NextResponse } from 'next/server';
import {
  formatClock,
  getGameClient,
  getSchedule,
  getSupportedColumns,
  getWibDateKey,
  isGameActive,
  isWithinSchedule,
  minSolveSeconds,
  readGameSettings,
  resolveGameConfig,
  validateIdentity,
  whatsappVariants,
} from '@/lib/game/server';

export const dynamic = 'force-dynamic';

const VOUCHER_CANDIDATES = 5;
const WINNER_OPTIONAL_COLUMNS = [
  'ip',
  'device_type',
  'browser',
  'os',
  'user_agent',
  'play_duration',
] as const;

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  let supabase: ReturnType<typeof getGameClient> | null = null;
  let playerId: string | null = null;
  let claimedVoucherId: string | null = null;
  let recordedWinnerId: string | null = null;

  try {
    supabase = getGameClient();

    const settings = await readGameSettings(supabase);
    const config = resolveGameConfig(settings);
    const today = getWibDateKey();

    if (!isGameActive(settings)) {
      return fail('Game sedang tidak aktif.', 403);
    }

    if (!isWithinSchedule(settings)) {
      const { start, end } = getSchedule(settings);
      return fail(
        `Game hanya aktif jam ${formatClock(start)} - ${formatClock(end)} WIB.`,
        403
      );
    }

    const payload = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!payload) return fail('Permintaan tidak valid.');

    const parsed = validateIdentity(payload);
    if (!parsed.ok) return fail(parsed.message);

    const { whatsapp } = parsed.identity;
    const claimed = Number(payload.duration);
    if (!Number.isFinite(claimed) || claimed <= 0) {
      return fail('Durasi permainan tidak valid.');
    }

    const { data: player } = await supabase
      .from('game_players')
      .select('id, nama, whatsapp, status, ip, browser, os, device_type, user_agent, created_at')
      .in('whatsapp', whatsappVariants(whatsapp))
      .eq('play_date', today)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!player) {
      return fail('Kamu belum memulai permainan hari ini.');
    }

    playerId = player.id;

    if (player.status !== 'playing') {
      return fail(
        player.status === 'won'
          ? 'Kamu sudah mengklaim voucher hari ini.'
          : 'Permainanmu sudah berakhir.',
        409
      );
    }

    // Per-player mutex: only one in-flight finish may proceed, which blocks
    // double-clicks and replayed /api/game/finish calls from winning twice.
    const { data: lockedRow } = await supabase
      .from('game_players')
      .update({ status: 'finishing' })
      .eq('id', player.id)
      .eq('status', 'playing')
      .select('id')
      .maybeSingle();

    if (!lockedRow) {
      return fail('Permainanmu sudah berakhir.', 409);
    }

    const elapsed = (Date.now() - new Date(player.created_at).getTime()) / 1000;

    // `elapsed` is measured server-side and is the authoritative bound.
    // `claimed` is client-reported, so it may only be checked for plausibility:
    // not impossibly fast, and never longer than the real elapsed time.
    const minSolve = minSolveSeconds(config);
    const maxElapsedSeconds = config.timer * config.lives + 300;

    if (elapsed < minSolve) {
      await supabase.from('game_players').update({ status: 'flagged_fast' }).eq('id', player.id);
      return fail('Permainan selesai terlalu cepat. Deteksi upaya manipulasi.');
    }
    if (elapsed > maxElapsedSeconds) {
      await supabase.from('game_players').update({ status: 'lost_timeout' }).eq('id', player.id);
      return fail('Sesi permainan sudah berakhir.');
    }
    if (claimed < minSolve) {
      await supabase.from('game_players').update({ status: 'flagged_fast' }).eq('id', player.id);
      return fail('Durasi permainan tidak masuk akal. Deteksi upaya manipulasi.');
    }
    if (claimed > elapsed + 20) {
      await supabase.from('game_players').update({ status: 'flagged_time' }).eq('id', player.id);
      return fail('Durasi tidak sesuai dengan waktu server. Deteksi upaya manipulasi.');
    }

    const { count: currentWinners } = await supabase
      .from('game_daily_winners')
      .select('*', { count: 'exact', head: true })
      .eq('tanggal', today);

    if ((currentWinners ?? 0) >= config.maxWinners) {
      await supabase
        .from('game_players')
        .update({ status: 'lost_max_reached' })
        .eq('id', player.id);
      return fail(
        `Maaf, kuota ${config.maxWinners} pemenang hari ini sudah penuh. Coba lagi besok!`,
        409
      );
    }

    const { data: candidates } = await supabase
      .from('game_vouchers')
      .select('id, code')
      .eq('status', 'unused')
      .order('id', { ascending: true })
      .limit(VOUCHER_CANDIDATES);

    if (!candidates || candidates.length === 0) {
      await supabase
        .from('game_players')
        .update({ status: 'failed_no_voucher' })
        .eq('id', player.id);
      return fail('Mohon maaf, kuota voucher hari ini sudah habis.', 409);
    }

    let voucher: { id: string; code: string } | null = null;
    for (const candidate of candidates) {
      const { data: claimedRows, error: claimError } = await supabase
        .from('game_vouchers')
        .update({
          status: 'used',
          claimed_by: whatsapp,
          claimed_at: new Date().toISOString(),
          player_ip: player.ip,
        })
        .eq('id', candidate.id)
        .eq('status', 'unused')
        .select('id, code')
        .maybeSingle();

      if (claimError) {
        console.error('Voucher claim error:', claimError);
        continue;
      }

      if (claimedRows) {
        voucher = claimedRows;
        claimedVoucherId = claimedRows.id;
        break;
      }
    }

    if (!voucher) {
      await supabase
        .from('game_players')
        .update({ status: 'playing' })
        .eq('id', player.id)
        .eq('status', 'finishing');
      return fail('Voucher sedang diklaim pemain lain. Silakan coba lagi.', 409);
    }

const optional = await getSupportedColumns(supabase, 'game_daily_winners', WINNER_OPTIONAL_COLUMNS);

    const winnerRow: Record<string, unknown> = {
      tanggal: today,
      nama: player.nama,
      whatsapp: player.whatsapp,
      voucher_code: voucher.code,
      ...(optional.has('ip') ? { ip: player.ip } : {}),
      ...(optional.has('device_type') ? { device_type: player.device_type } : {}),
      ...(optional.has('browser') ? { browser: player.browser } : {}),
      ...(optional.has('os') ? { os: player.os } : {}),
      ...(optional.has('user_agent') ? { user_agent: player.user_agent } : {}),
      ...(optional.has('play_duration') ? { play_duration: Math.round(elapsed) } : {}),
    };

    const { data: insertedWinner, error: winnerError } = await supabase
      .from('game_daily_winners')
      .insert([winnerRow])
      .select('id')
      .maybeSingle();

    const winnerRowId = insertedWinner?.id;
    if (winnerError || !winnerRowId) {
      console.error('Winner insert error:', winnerError);
      await supabase
        .from('game_vouchers')
        .update({ status: 'unused', claimed_by: null, claimed_at: null, player_ip: null })
        .eq('id', voucher.id);
      claimedVoucherId = null;
      await supabase
        .from('game_players')
        .update({ status: 'failed_record' })
        .eq('id', player.id);
      return fail('Gagal menyimpan data pemenang. Silakan coba lagi.', 500);
    }

    recordedWinnerId = winnerRowId;

    const { count: winnersAfter } = await supabase
      .from('game_daily_winners')
      .select('*', { count: 'exact', head: true })
      .eq('tanggal', today);

    if ((winnersAfter ?? 0) > config.maxWinners) {
      await supabase.from('game_daily_winners').delete().eq('id', winnerRowId);
      recordedWinnerId = null;
      await supabase
        .from('game_vouchers')
        .update({ status: 'unused', claimed_by: null, claimed_at: null, player_ip: null })
        .eq('id', voucher.id);
      claimedVoucherId = null;
      await supabase
        .from('game_players')
        .update({ status: 'lost_max_reached' })
        .eq('id', player.id);
      return fail(
        `Maaf, kuota ${config.maxWinners} pemenang hari ini sudah penuh. Coba lagi besok!`,
        409
      );
    }

    await supabase.from('game_players').update({ status: 'won' }).eq('id', player.id);

    return NextResponse.json({
      success: true,
      isWinner: true,
      voucher: voucher.code,
      message: 'Selamat! Anda memenangkan voucher.',
    });
  } catch (error) {
    console.error('Game finish error:', error);

    if (supabase) {
      if (claimedVoucherId && !recordedWinnerId) {
        await supabase
          .from('game_vouchers')
          .update({ status: 'unused', claimed_by: null, claimed_at: null, player_ip: null })
          .eq('id', claimedVoucherId);
      }
      if (playerId && !recordedWinnerId) {
        await supabase
          .from('game_players')
          .update({ status: 'playing' })
          .eq('id', playerId)
          .eq('status', 'finishing');
      }
    }

    return fail('Terjadi kesalahan sistem.', 500);
  }
}