import { Metadata } from 'next';
import Link from 'next/link';
import './game.css';
import MemoryGame, { type PublicGameConfig, type WinnerItem } from '@/components/MemoryGame';
import {
  DEFAULT_GAME_SCHEDULE,
  formatClock,
  getGameClient,
  getSchedule,
  getWibDateKey,
  isGameActive,
  isWithinSchedule,
  readGameSettings,
  resolveGameConfig,
} from '@/lib/game/server';
import { getPublicSiteSettings } from '@/lib/data/public';
import { extractInstagramHandle } from '@/lib/game/victory-card';

export const metadata: Metadata = {
  title: 'Memory Game | Svarga Dimsum',
  description: 'Mainkan memory game Svarga Dimsum dan menangkan voucher diskon spesial.',
};

export const dynamic = 'force-dynamic';

export default async function GamePage() {
  let settingsObj: Record<string, string> = {};
  let todayWinners: WinnerItem[] = [];
  let todayPlayersCount = 0;

  try {
    const supabase = getGameClient();
    const today = getWibDateKey();
    const [loadedSettings, winnersRes, playersRes] = await Promise.all([
      readGameSettings(supabase),
      supabase
        .from('game_daily_winners')
        .select('nama, waktu_menang')
        .eq('tanggal', today)
        .order('waktu_menang', { ascending: true }),
      supabase
        .from('game_players')
        .select('*', { count: 'exact', head: true })
        .eq('play_date', today),
    ]);
    settingsObj = loadedSettings;
    todayWinners = (winnersRes.data || []).map((w) => ({
      nama: w.nama,
      waktu: w.waktu_menang,
    }));
    todayPlayersCount = playersRes.count ?? 0;
  } catch (err) {
    console.warn('GamePage initial load fallback:', err instanceof Error ? err.message : err);
  }

  const siteSettings = await getPublicSiteSettings();
  const contactInfo = (siteSettings.contact_info as { phone?: string } | undefined) || {};
  const adminWhatsapp = contactInfo.phone || '6285213963005';
  const brandInstagram = extractInstagramHandle(siteSettings.social_links);

  const activeFlag = isGameActive(settingsObj);
  const inSchedule = isWithinSchedule(settingsObj);
  const { start, end } = getSchedule(settingsObj);
  const startHour = settingsObj.game_start_hour || DEFAULT_GAME_SCHEDULE.start;
  const endHour = settingsObj.game_end_hour || DEFAULT_GAME_SCHEDULE.end;

  const config = resolveGameConfig(settingsObj);
  const { difficulty, timer, lives, pairs, maxWinners, maxPlayers } = config;

  let initialStatus: 'OPEN' | 'CLOSED' | 'WINNER_EXISTS' = 'OPEN';
  let initialMessage = '';

  if (!activeFlag) {
    initialStatus = 'CLOSED';
    initialMessage = 'Game sedang tidak aktif.';
  } else if (!inSchedule) {
    initialStatus = 'CLOSED';
    initialMessage = `Game aktif jam ${formatClock(start)} - ${formatClock(end)} WIB.`;
  } else if (todayWinners.length >= maxWinners) {
    initialStatus = 'WINNER_EXISTS';
    initialMessage = `Kuota ${maxWinners} pemenang hari ini sudah terpenuhi.`;
  } else if (todayPlayersCount >= maxPlayers) {
    initialStatus = 'CLOSED';
    initialMessage = 'Kuota pemain hari ini sudah penuh. Coba lagi besok!';
  }

  const initialConfig: PublicGameConfig = {
    difficulty,
    timer,
    lives,
    pairs,
    maxWinners,
    currentWinners: todayWinners.length,
    maxPlayers,
    currentPlayers: todayPlayersCount,
  };

  const diffLabel = difficulty === 'easy' ? 'Mudah' : difficulty === 'hard' ? 'Sulit' : 'Sedang';
  const diffColor = difficulty === 'easy' ? '#15803d' : difficulty === 'hard' ? '#b91c1c' : '#b45309';

  return (
    <>
      <h1 className="sr-only">Memory Game Svarga Dimsum</h1>

      <section className="game-page-container">
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <Link href="/" className="back-link-game">
            <i className="fas fa-arrow-left"></i> Kembali ke Beranda
          </Link>

          <div className="game-header">
            <span className="game-kicker">
              <span className="game-kicker-dot" aria-hidden="true" />
              SVARGA CHALLENGE
            </span>
            <h2>Uji Ingatanmu, <span>Menangkan Voucher!</span></h2>
            <p>
              Cocokkan seluruh {pairs} pasangan kartu menu Svarga Dimsum secepat mungkin untuk mendapatkan kode voucher spesial hari ini.
            </p>
            <div className="game-meta-bar">
              <div className="meta-chip">
                <i className="fas fa-signal" style={{ color: diffColor }} aria-hidden="true" />
                Level: <span style={{ color: diffColor }}>{diffLabel}</span>
              </div>
              <div className="meta-chip">
                <i className="fas fa-th" aria-hidden="true" />
                {pairs} pasang ({pairs * 2} kartu)
              </div>
              <div className="meta-chip">
                <i className="fas fa-clock" aria-hidden="true" />
                {timer}s / ronde
              </div>
              <div className="meta-chip">
                <i className="fas fa-heart" aria-hidden="true" />
                {lives} nyawa
              </div>
              <div className="meta-chip">
                <i className="fas fa-trophy" aria-hidden="true" />
                {maxWinners} pemenang/hari
              </div>
              <div className="meta-chip">
                <i className="fas fa-calendar" aria-hidden="true" />
                {startHour} - {endHour} WIB
              </div>
              {!activeFlag && (
                <div className="meta-chip is-closed">
                  <i className="fas fa-lock" aria-hidden="true" /> Game sedang tidak aktif
                </div>
              )}
            </div>
          </div>

          <MemoryGame
            initialStatus={initialStatus}
            initialMessage={initialMessage}
            initialConfig={initialConfig}
            initialTodayWinners={todayWinners}
            adminWhatsapp={adminWhatsapp}
            brandInstagram={brandInstagram}
          />

          <div className="guide-grid">
            <div className="guide-card">
              <h3><i className="fas fa-book-open"></i> Aturan Main</h3>
              <ul>
                <li>Kamu memiliki {lives} kesempatan (nyawa) setiap harinya.</li>
                <li>Setiap ronde dibatasi waktu {timer} detik.</li>
                <li>Jika waktu habis sebelum semua kartu terbuka, nyawa berkurang 1.</li>
                <li>Jika nyawa habis, kamu harus menunggu besok untuk bermain lagi.</li>
                <li>Hanya {maxWinners} pemenang yang bisa menang setiap hari.</li>
                <li>Maksimal {maxPlayers} pemain bisa mulai bermain setiap hari.</li>
                <li>Satu nomor WhatsApp hanya bisa bermain satu kali per hari.</li>
              </ul>
            </div>
            <div className="guide-card">
              <h3><i className="fas fa-gamepad"></i> Cara Bermain</h3>
              <ul>
                <li>Klik pada kartu untuk membukanya.</li>
                <li>Cari pasangan gambar yang sama secara berurutan.</li>
                <li>Jika gambar cocok, kartu akan tetap terbuka.</li>
                <li>Buka semua {pairs} pasangan kartu sebelum waktu habis untuk menang!</li>
              </ul>
            </div>
            <div className="guide-card">
              <h3><i className="fas fa-ticket-alt"></i> Klaim Voucher</h3>
              <ul>
                <li>Setelah menang, kode voucher otomatis akan muncul di layar.</li>
                <li>Salin atau screenshot kode voucher tersebut.</li>
                <li>Klik tombol WhatsApp untuk mengirimkan kode ke admin kami.</li>
                <li>Voucher berlaku untuk pembelian via WhatsApp atau langsung di outlet.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
