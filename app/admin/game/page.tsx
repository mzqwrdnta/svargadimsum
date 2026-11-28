import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import {
  DEFAULT_GAME_SCHEDULE,
  GAME_LIVES_RANGE,
  GAME_PAIRS_RANGE,
  GAME_TIMER_RANGE,
  clampInt,
  minTimerForPairs,
} from '@/lib/game/config';
import GameContent, { type AdminSettings } from './GameContent';
import { adminStyles } from '../styles';

function revalidateGamePages() {
  revalidatePath('/admin/game');
  revalidatePath('/game');
}

export default async function GamePage() {
  const supabase = await createClient();

  const [
    { data: allPlayers },
    { count: winnersCount },
    { data: vouchers },
    { data: recentWinners },
    { data: gameSettings },
  ] = await Promise.all([
    supabase.from('game_players').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('game_daily_winners').select('*', { count: 'exact', head: true }),
    supabase.from('game_vouchers').select('*').order('created_at', { ascending: false }),
    supabase.from('game_daily_winners').select('*').order('waktu_menang', { ascending: false }).limit(100),
    supabase.from('game_settings').select('key, value'),
  ]);

  const settingsObj = (gameSettings ?? []).reduce<AdminSettings>((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});
  const unusedVouchers = (vouchers ?? []).filter((v) => v.status === 'unused');
  const usedVouchers = (vouchers ?? []).filter((v) => v.status === 'used');

  async function addVoucher(formData: FormData) {
    'use server';
    const supabaseServer = await createClient();
    const raw = String(formData.get('codes') || '');
    const codes = Array.from(
      new Set(raw.split(/[\n,]+/).map((c) => c.trim().toUpperCase()).filter(Boolean)),
    );
    if (codes.length === 0) return { ok: false, error: 'Masukkan minimal 1 kode voucher.' };

    const inserts = codes.map((code) => ({ code, status: 'unused' }));
    const { data, error } = await supabaseServer
      .from('game_vouchers')
      .upsert(inserts, { onConflict: 'code', ignoreDuplicates: true })
      .select('*');

    if (error) return { ok: false, error: error.message };
    revalidateGamePages();
    return { ok: true, added: data || [], count: codes.length };
  }

  async function deleteVoucher(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('game_vouchers').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateGamePages();
    return { ok: true };
  }

  async function saveAllSettings(formData: FormData) {
    'use server';
    const supabaseServer = await createClient();

    const startHour = String(formData.get('game_start_hour') || DEFAULT_GAME_SCHEDULE.start).trim();
    const endHour = String(formData.get('game_end_hour') || DEFAULT_GAME_SCHEDULE.end).trim();
    const difficulty = String(formData.get('game_difficulty') || 'medium');
    const pairs = clampInt(formData.get('game_pairs'), GAME_PAIRS_RANGE.min, GAME_PAIRS_RANGE.max, 6);
    const rawTimer = clampInt(formData.get('game_timer'), GAME_TIMER_RANGE.min, GAME_TIMER_RANGE.max, 45);
    const timer = Math.max(rawTimer, minTimerForPairs(pairs));
    const lives = clampInt(formData.get('game_lives'), GAME_LIVES_RANGE.min, GAME_LIVES_RANGE.max, 3);
    const maxWinners = clampInt(formData.get('game_max_winners'), 1, 100, 1);
    const maxPlayers = clampInt(formData.get('game_max_players'), 1, 100000, 500);
    const maxPlaysPerIp = clampInt(formData.get('game_max_plays_per_ip'), 1, 100, 5);

    const rows = [
      { key: 'game_start_hour', value: startHour },
      { key: 'game_end_hour', value: endHour },
      { key: 'game_difficulty', value: difficulty },
      { key: 'game_pairs', value: String(pairs) },
      { key: 'game_timer', value: String(timer) },
      { key: 'game_lives', value: String(lives) },
      { key: 'game_max_winners', value: String(maxWinners) },
      { key: 'game_max_players', value: String(maxPlayers) },
      { key: 'game_max_plays_per_ip', value: String(maxPlaysPerIp) },
    ];

    const { error } = await supabaseServer
      .from('game_settings')
      .upsert(rows, { onConflict: 'key' });

    if (error) return { ok: false, error: error.message };

    const updated = rows.reduce<AdminSettings>((acc, r) => {
      acc[r.key] = r.value;
      return acc;
    }, {});
    revalidateGamePages();
    return { ok: true, settings: updated };
  }

  async function toggleGameActive(formData: FormData) {
    'use server';
    const supabaseServer = await createClient();
    const value = String(formData.get('value') || 'false');
    const { error } = await supabaseServer
      .from('game_settings')
      .upsert({ key: 'game_active', value }, { onConflict: 'key' });
    if (error) return { ok: false, error: error.message };
    revalidateGamePages();
    return { ok: true };
  }

  async function deleteWinner(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('game_daily_winners').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateGamePages();
    return { ok: true };
  }

  async function deletePlayer(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('game_players').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateGamePages();
    return { ok: true };
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Memory Game</h1>
            <p className="admin-page-subtitle">Atur aturan game, stok voucher, riwayat pemain, dan pemenang harian</p>
          </div>
        </div>

        <GameContent
          allPlayers={allPlayers || []}
          winnersCount={winnersCount || 0}
          unusedCount={unusedVouchers.length}
          usedCount={usedVouchers.length}
          recentWinners={recentWinners || []}
          vouchers={vouchers || []}
          settings={settingsObj}
          addVoucher={addVoucher}
          deleteVoucher={deleteVoucher}
          saveAllSettings={saveAllSettings}
          toggleGameActive={toggleGameActive}
          deleteWinner={deleteWinner}
          deletePlayer={deletePlayer}
        />
      </div>
    </>
  );
}
