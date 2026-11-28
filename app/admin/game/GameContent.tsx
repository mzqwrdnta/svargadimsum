'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_GAME_SCHEDULE,
  DIFFICULTY_PRESETS,
  GAME_LIVES_RANGE,
  GAME_PAIRS_RANGE,
  GAME_TIMER_RANGE,
  boardColumns,
  minTimerForPairs,
  resolveGameConfig,
} from '@/lib/game/config';

export type AdminSettings = Record<string, string>;

export type PlayerRecord = {
  id: string;
  nama: string;
  whatsapp: string;
  ip: string | null;
  status: string;
  play_date: string | null;
  created_at: string;
  browser: string | null;
  os: string | null;
  device_type: string | null;
};

export type WinnerRecord = {
  id: string;
  tanggal: string;
  nama: string;
  whatsapp: string;
  voucher_code: string;
  waktu_menang: string;
  play_duration: number | null;
  ip: string | null;
  device_type: string | null;
};

export type VoucherRecord = {
  id: string;
  code: string;
  status: string;
  claimed_by: string | null;
  claimed_at: string | null;
};

type GameContentProps = {
  allPlayers: PlayerRecord[];
  winnersCount: number;
  unusedCount: number;
  usedCount: number;
  recentWinners: WinnerRecord[];
  vouchers: VoucherRecord[];
  settings: AdminSettings;
  addVoucher: (formData: FormData) => Promise<{ ok: boolean; added?: VoucherRecord[]; error?: string }>;
  deleteVoucher: (id: string) => Promise<{ ok: boolean; error?: string }>;
  saveAllSettings: (formData: FormData) => Promise<{ ok: boolean; settings?: AdminSettings; error?: string }>;
  toggleGameActive: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  deleteWinner: (id: string) => Promise<{ ok: boolean; error?: string }>;
  deletePlayer: (id: string) => Promise<{ ok: boolean; error?: string }>;
};

export default function GameContent({
  allPlayers: initialPlayers,
  winnersCount: initialWinnersCount,
  unusedCount: initialUnusedCount,
  usedCount: initialUsedCount,
  recentWinners: initialWinners,
  vouchers: initialVouchers,
  settings: initialSettings,
  addVoucher,
  deleteVoucher,
  saveAllSettings,
  toggleGameActive,
  deleteWinner,
  deletePlayer,
}: GameContentProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'overview' | 'settings' | 'vouchers' | 'players' | 'winners'>('overview');
  const [players, setPlayers] = useState(initialPlayers);
  const [winners, setWinners] = useState(initialWinners);
  const [winnersCount, setWinnersCount] = useState(initialWinnersCount);
  const [vouchers, setVouchers] = useState(initialVouchers);
  const [settings, setSettings] = useState(initialSettings);

  const [showAddVoucher, setShowAddVoucher] = useState(false);
  const [voucherFilter, setVoucherFilter] = useState<'all' | 'unused' | 'used'>('all');
  const [playerQuery, setPlayerQuery] = useState('');
  const [winnerQuery, setWinnerQuery] = useState('');

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [addingVouchers, setAddingVouchers] = useState(false);

  const [gameActive, setGameActive] = useState(initialSettings.game_active === 'true');

  // Controlled form state for Settings tab
  const resolved = useMemo(() => resolveGameConfig(settings), [settings]);
  const [startHour, setStartHour] = useState(settings.game_start_hour || DEFAULT_GAME_SCHEDULE.start);
  const [endHour, setEndHour] = useState(settings.game_end_hour || DEFAULT_GAME_SCHEDULE.end);
  const [difficulty, setDifficulty] = useState(resolved.difficulty);
  const [pairs, setPairs] = useState(resolved.pairs);
  const [timer, setTimer] = useState(resolved.timer);
  const [lives, setLives] = useState(resolved.lives);
  const [maxWinners, setMaxWinners] = useState(resolved.maxWinners);
  const [maxPlayers, setMaxPlayers] = useState(resolved.maxPlayers);
  const [maxPlaysPerIp, setMaxPlaysPerIp] = useState(resolved.maxPlaysPerIp);

  const [prevSyncedProps, setPrevSyncedProps] = useState({
    initialPlayers,
    initialWinners,
    initialWinnersCount,
    initialVouchers,
    initialSettings,
  });

  if (
    prevSyncedProps.initialPlayers !== initialPlayers ||
    prevSyncedProps.initialWinners !== initialWinners ||
    prevSyncedProps.initialWinnersCount !== initialWinnersCount ||
    prevSyncedProps.initialVouchers !== initialVouchers ||
    prevSyncedProps.initialSettings !== initialSettings
  ) {
    setPrevSyncedProps({
      initialPlayers,
      initialWinners,
      initialWinnersCount,
      initialVouchers,
      initialSettings,
    });
    setPlayers(initialPlayers);
    setWinners(initialWinners);
    setWinnersCount(initialWinnersCount);
    setVouchers(initialVouchers);
    setSettings(initialSettings);
    setGameActive(initialSettings.game_active === 'true');
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const unusedCount = vouchers.filter((v) => v.status === 'unused').length || (vouchers.length === 0 ? initialUnusedCount : 0);
  const usedCount = vouchers.filter((v) => v.status === 'used').length || (vouchers.length === 0 ? initialUsedCount : 0);

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const todayPlayers = players.filter((p) => p.play_date === today);
  const todayWinnersList = winners.filter((w) => w.tanggal === today);

  const tabs = [
    { id: 'overview' as const, label: 'Ringkasan' },
    { id: 'settings' as const, label: 'Pengaturan Game' },
    { id: 'vouchers' as const, label: `Voucher (${unusedCount})` },
    { id: 'players' as const, label: `Pemain (${players.length})` },
    { id: 'winners' as const, label: `Pemenang (${winnersCount})` },
  ];

  const handleToggle = async () => {
    const newVal = !gameActive;
    setGameActive(newVal);
    const fd = new FormData();
    fd.append('value', newVal ? 'true' : 'false');
    const res = await toggleGameActive(fd);
    if (res.ok) {
      setSettings((prev) => ({ ...prev, game_active: newVal ? 'true' : 'false' }));
      showToast(newVal ? 'Game diaktifkan' : 'Game dinonaktifkan', 'success');
      router.refresh();
    } else {
      setGameActive(!newVal);
      showToast(res.error || 'Gagal mengubah status game', 'error');
    }
  };

  const applyDifficultyPreset = (presetKey: string) => {
    setDifficulty(presetKey);
    const preset = DIFFICULTY_PRESETS[presetKey];
    if (preset) {
      setPairs(preset.pairs);
      setTimer(preset.timer);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingAll) return;
    setSavingAll(true);

    const effectiveTimer = Math.max(timer, minTimerForPairs(pairs));
    if (effectiveTimer !== timer) {
      setTimer(effectiveTimer);
    }

    const fd = new FormData();
    fd.append('game_start_hour', startHour);
    fd.append('game_end_hour', endHour);
    fd.append('game_difficulty', difficulty);
    fd.append('game_pairs', String(pairs));
    fd.append('game_timer', String(effectiveTimer));
    fd.append('game_lives', String(lives));
    fd.append('game_max_winners', String(maxWinners));
    fd.append('game_max_players', String(maxPlayers));
    fd.append('game_max_plays_per_ip', String(maxPlaysPerIp));

    const res = await saveAllSettings(fd);
    setSavingAll(false);
    if (res.ok) {
      if (res.settings) {
        setSettings((prev) => ({ ...prev, ...res.settings }));
      }
      showToast('Semua pengaturan game berhasil disimpan!', 'success');
      router.refresh();
    } else {
      showToast(res.error || 'Gagal menyimpan pengaturan', 'error');
    }
  };

  const handleAddVouchers = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (addingVouchers) return;
    setAddingVouchers(true);
    const fd = new FormData(e.currentTarget);
    const res = await addVoucher(fd);
    setAddingVouchers(false);
    if (res.ok) {
      if (res.added && res.added.length > 0) {
        setVouchers((prev) => [...res.added!, ...prev]);
      }
      setShowAddVoucher(false);
      showToast('Voucher berhasil ditambahkan', 'success');
      router.refresh();
    } else {
      showToast(res.error || 'Gagal menambah voucher', 'error');
    }
  };

  const handleDeleteVoucher = async (id: string) => {
    const prev = vouchers;
    setVouchers((v) => v.filter((x) => x.id !== id));
    setConfirmId(null);
    const res = await deleteVoucher(id);
    if (!res.ok) {
      setVouchers(prev);
      showToast(res.error || 'Gagal menghapus voucher', 'error');
    } else {
      showToast('Voucher dihapus', 'success');
      router.refresh();
    }
  };

  const handleDeletePlayer = async (id: string) => {
    const prev = players;
    setPlayers((p) => p.filter((x) => x.id !== id));
    setConfirmId(null);
    const res = await deletePlayer(id);
    if (!res.ok) {
      setPlayers(prev);
      showToast(res.error || 'Gagal menghapus pemain', 'error');
    } else {
      showToast('Data pemain dihapus', 'success');
      router.refresh();
    }
  };

  const handleDeleteWinner = async (id: string) => {
    const prev = winners;
    setWinners((w) => w.filter((x) => x.id !== id));
    setWinnersCount((c) => Math.max(0, c - 1));
    setConfirmId(null);
    const res = await deleteWinner(id);
    if (!res.ok) {
      setWinners(prev);
      setWinnersCount(prev.length);
      showToast(res.error || 'Gagal menghapus pemenang', 'error');
    } else {
      showToast('Data pemenang dihapus', 'success');
      router.refresh();
    }
  };

  const filteredVouchers = vouchers.filter((v) => {
    if (voucherFilter === 'all') return true;
    return v.status === voucherFilter;
  });

  const filteredPlayers = players.filter((p) => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return true;
    return p.nama.toLowerCase().includes(q) || p.whatsapp.toLowerCase().includes(q);
  });

  const filteredWinners = winners.filter((w) => {
    const q = winnerQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      w.nama.toLowerCase().includes(q) ||
      w.whatsapp.toLowerCase().includes(q) ||
      w.voucher_code.toLowerCase().includes(q)
    );
  });

  const boardPreview = boardColumns(pairs);
  const minRequiredTimer = minTimerForPairs(pairs);

  return (
    <>
      <div className="admin-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setConfirmId(null);
            }}
            className={`admin-tab-btn ${tab === t.id ? 'active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="admin-stat-grid">
            <div className="admin-stat-card">
              <div className="admin-stat-icon" style={{ background: 'rgba(59,130,246,0.1)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
              </div>
              <div>
                <div className="admin-stat-value">{todayPlayers.length}</div>
                <div className="admin-stat-label">Pemain Hari Ini</div>
              </div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-icon" style={{ background: 'rgba(16,185,129,0.1)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <div>
                <div className="admin-stat-value">{todayWinnersList.length} / {maxWinners}</div>
                <div className="admin-stat-label">Pemenang Hari Ini</div>
              </div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-icon" style={{ background: 'rgba(255,107,53,0.1)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FF6B35" strokeWidth="2"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/></svg>
              </div>
              <div>
                <div className="admin-stat-value">{unusedCount}</div>
                <div className="admin-stat-label">Voucher Tersedia</div>
              </div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-icon" style={{ background: gameActive ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={gameActive ? '#10b981' : '#ef4444'} strokeWidth="2">
                  {gameActive ? <path d="M5 13l4 4L19 7"/> : <path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>}
                </svg>
              </div>
              <div>
                <div className="admin-stat-value" style={{ color: gameActive ? '#10b981' : '#ef4444' }}>{gameActive ? 'Aktif' : 'Nonaktif'}</div>
                <div className="admin-stat-label">Status Game</div>
              </div>
            </div>
          </div>

          <div className="admin-card" style={{ marginBottom: '20px' }}>
            <div className="admin-card-header">
              <div className="admin-card-title">Kontrol Cepat</div>
              <a href="/game" target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-ghost admin-btn-sm">
                Buka Halaman Game
              </a>
            </div>
            <div className="admin-card-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: gameActive ? '#f0fdf4' : '#fef2f2', borderRadius: '10px', border: `1px solid ${gameActive ? '#bbf7d0' : '#fecaca'}`, gap: '12px' }}>
                <div>
                  <div style={{ fontWeight: '700', color: '#0f172a' }}>Fitur Memory Game</div>
                  <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                    {gameActive
                      ? `Aktif pada jam ${startHour} - ${endHour} WIB (${pairs} pasang kartu, ${timer}s, ${lives} nyawa)`
                      : 'Game saat ini ditutup untuk pengunjung'}
                  </div>
                </div>
                <button type="button" onClick={handleToggle} className={`admin-toggle ${gameActive ? 'active' : ''}`} aria-label="Toggle status game" />
              </div>
            </div>
          </div>
        </>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">Pengaturan Aturan &amp; Jadwal Game</div>
            <button type="submit" disabled={savingAll} className="admin-btn admin-btn-primary">
              {savingAll ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
            </button>
          </div>
          <div className="admin-card-body">
            <div className="admin-section-title">Jadwal Harian (WIB)</div>
            <div className="admin-grid-2" style={{ marginBottom: '12px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Jam Mulai</label>
                <input
                  type="time"
                  value={startHour}
                  onChange={(e) => setStartHour(e.target.value)}
                  className="admin-input"
                  required
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Jam Selesai</label>
                <input
                  type="time"
                  value={endHour}
                  onChange={(e) => setEndHour(e.target.value)}
                  className="admin-input"
                  required
                />
              </div>
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '20px' }}>
              Game hanya dapat dimainkan pada rentang jam WIB ini (jika jam mulai = jam selesai, aktif 24 jam).
            </p>

            <div className="admin-divider" />
            <div className="admin-section-title">Tingkat Kesulitan &amp; Papan Kartu</div>

            <div className="admin-form-group">
              <label className="admin-label">Preset Level (klik untuk mengisi otomatis jumlah pasang &amp; timer)</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {Object.entries(DIFFICULTY_PRESETS).map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyDifficultyPreset(key)}
                    className={`admin-pill ${difficulty === key ? 'active' : ''}`}
                  >
                    {preset.label} ({preset.pairs} pasang, {preset.timer}s)
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-grid-3" style={{ marginBottom: '12px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Card Pairs ({GAME_PAIRS_RANGE.min} - {GAME_PAIRS_RANGE.max})</label>
                <input
                  type="number"
                  min={GAME_PAIRS_RANGE.min}
                  max={GAME_PAIRS_RANGE.max}
                  value={pairs}
                  onChange={(e) => setPairs(Number(e.target.value))}
                  className="admin-input"
                />
                <p style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                  Preview papan: <strong>{pairs * 2} kartu</strong> (Desktop {boardPreview.cols} kol / HP {boardPreview.colsSm} kol)
                </p>
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Timer per Ronde (detik)</label>
                <input
                  type="number"
                  min={GAME_TIMER_RANGE.min}
                  max={GAME_TIMER_RANGE.max}
                  value={timer}
                  onChange={(e) => setTimer(Number(e.target.value))}
                  className="admin-input"
                />
                <p style={{ fontSize: '11px', color: timer < minRequiredTimer ? '#d97706' : '#64748b', marginTop: '4px' }}>
                  {timer < minRequiredTimer
                    ? `Minimal ${minRequiredTimer}s untuk ${pairs} pasang (otomatis disesuaikan saat simpan).`
                    : `Minimum wajar: ${minRequiredTimer}s`}
                </p>
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Nyawa / Kesempatan ({GAME_LIVES_RANGE.min} - {GAME_LIVES_RANGE.max})</label>
                <input
                  type="number"
                  min={GAME_LIVES_RANGE.min}
                  max={GAME_LIVES_RANGE.max}
                  value={lives}
                  onChange={(e) => setLives(Number(e.target.value))}
                  className="admin-input"
                />
              </div>
            </div>

            <div className="admin-divider" />
            <div className="admin-section-title">Kuota &amp; Anti-Cheat</div>

            <div className="admin-grid-3" style={{ marginBottom: '20px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Max Pemenang / Hari</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={maxWinners}
                  onChange={(e) => setMaxWinners(Number(e.target.value))}
                  className="admin-input"
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Max Pemain / Hari</label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="admin-input"
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Max Main per IP / Hari</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={maxPlaysPerIp}
                  onChange={(e) => setMaxPlaysPerIp(Number(e.target.value))}
                  className="admin-input"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={savingAll} className="admin-btn admin-btn-primary">
                {savingAll ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
              </button>
            </div>
          </div>
        </form>
      )}

      {tab === 'vouchers' && (
        <>
          <div className="admin-card" style={{ marginBottom: '20px' }}>
            <div className="admin-card-header">
              <div className="admin-card-title">Stok Kode Voucher</div>
              <button type="button" onClick={() => setShowAddVoucher(!showAddVoucher)} className="admin-btn admin-btn-primary admin-btn-sm">
                + Tambah Voucher
              </button>
            </div>
            {showAddVoucher && (
              <div className="admin-card-body" style={{ background: '#f8fafc', borderTop: '1px solid #f1f5f9' }}>
                <form onSubmit={handleAddVouchers}>
                  <div className="admin-form-group">
                    <label className="admin-label">Kode Voucher (satu per baris atau pisahkan koma)</label>
                    <textarea name="codes" rows={4} className="admin-textarea" placeholder={"DIMSUM01\nDIMSUM02\nDIMSUM03"} style={{ fontFamily: 'monospace', fontSize: '13px' }} required />
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" disabled={addingVouchers} className="admin-btn admin-btn-success admin-btn-sm">
                      {addingVouchers ? 'Menyimpan...' : 'Simpan Voucher'}
                    </button>
                    <button type="button" onClick={() => setShowAddVoucher(false)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setVoucherFilter('all')} className={`admin-pill ${voucherFilter === 'all' ? 'active' : ''}`}>Semua ({vouchers.length})</button>
                <button type="button" onClick={() => setVoucherFilter('unused')} className={`admin-pill ${voucherFilter === 'unused' ? 'active' : ''}`}>Tersedia ({unusedCount})</button>
                <button type="button" onClick={() => setVoucherFilter('used')} className={`admin-pill ${voucherFilter === 'used' ? 'active' : ''}`}>Terpakai ({usedCount})</button>
              </div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Kode</th><th>Status</th><th>Diklaim Oleh</th><th>Waktu</th><th style={{ width: '140px', textAlign: 'right' }}>Aksi</th></tr></thead>
                <tbody>
                  {filteredVouchers.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>Belum ada voucher</td></tr>
                  ) : filteredVouchers.slice(0, 100).map((v) => (
                    <tr key={v.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: '700' }}>{v.code}</td>
                      <td><span className={`admin-badge ${v.status === 'unused' ? 'admin-badge-success' : 'admin-badge-warning'}`}>{v.status === 'unused' ? 'Tersedia' : 'Terpakai'}</span></td>
                      <td style={{ color: '#64748b' }}>{v.claimed_by || '-'}</td>
                      <td style={{ fontSize: '12px', color: '#64748b' }}>{v.claimed_at ? new Date(v.claimed_at).toLocaleString('id-ID') : '-'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {v.status === 'unused' && (
                          confirmId === `v-${v.id}` ? (
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button type="button" onClick={() => void handleDeleteVoucher(v.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                              <button type="button" onClick={() => setConfirmId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setConfirmId(`v-${v.id}`)} className="admin-btn admin-btn-danger admin-btn-sm">Hapus</button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'players' && (
        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">Semua Pemain ({filteredPlayers.length})</div>
            <input
              type="text"
              placeholder="Cari nama atau WA..."
              value={playerQuery}
              onChange={(e) => setPlayerQuery(e.target.value)}
              className="admin-input"
              style={{ width: '240px', maxWidth: '100%' }}
            />
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Tanggal</th><th>Nama</th><th>WhatsApp</th><th>IP</th><th>Perangkat</th><th>Status</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
              <tbody>
                {filteredPlayers.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>Belum ada pemain</td></tr>
                ) : filteredPlayers.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>{p.play_date || new Date(p.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ fontWeight: '600' }}>{p.nama}</td>
                    <td>{p.whatsapp}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '11px', color: '#64748b' }}>{p.ip || '-'}</td>
                    <td style={{ fontSize: '12px' }}>{[p.device_type, p.browser, p.os].filter(Boolean).join(' • ') || '-'}</td>
                    <td>
                      <span className={`admin-badge ${p.status === 'won' ? 'admin-badge-success' : p.status === 'playing' ? 'admin-badge-info' : p.status === 'lost' ? 'admin-badge-danger' : 'admin-badge-warning'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {confirmId === `p-${p.id}` ? (
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button type="button" onClick={() => void handleDeletePlayer(p.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                          <button type="button" onClick={() => setConfirmId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmId(`p-${p.id}`)} className="admin-btn admin-btn-danger admin-btn-sm">Hapus</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'winners' && (
        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">Daftar Pemenang ({winnersCount})</div>
            <input
              type="text"
              placeholder="Cari nama, WA, atau kode..."
              value={winnerQuery}
              onChange={(e) => setWinnerQuery(e.target.value)}
              className="admin-input"
              style={{ width: '240px', maxWidth: '100%' }}
            />
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Tanggal</th><th>Nama</th><th>WhatsApp</th><th>Voucher</th><th>Durasi</th><th>Perangkat</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
              <tbody>
                {filteredWinners.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>Belum ada pemenang</td></tr>
                ) : filteredWinners.map((w) => (
                  <tr key={w.id}>
                    <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>{w.tanggal || new Date(w.waktu_menang).toLocaleDateString('id-ID')}</td>
                    <td style={{ fontWeight: '600' }}>{w.nama}</td>
                    <td>{w.whatsapp}</td>
                    <td><span className="admin-badge admin-badge-success" style={{ fontFamily: 'monospace' }}>{w.voucher_code}</span></td>
                    <td style={{ fontSize: '12px' }}>{w.play_duration ? `${Math.round(w.play_duration)}s` : '-'}</td>
                    <td style={{ fontSize: '12px' }}>{w.device_type || '-'}</td>
                    <td style={{ textAlign: 'right' }}>
                      {confirmId === `w-${w.id}` ? (
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button type="button" onClick={() => void handleDeleteWinner(w.id)} className="admin-btn admin-btn-danger admin-btn-sm">Ya</button>
                          <button type="button" onClick={() => setConfirmId(null)} className="admin-btn admin-btn-ghost admin-btn-sm">Batal</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmId(`w-${w.id}`)} className="admin-btn admin-btn-danger admin-btn-sm">Hapus</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div className={`admin-toast ${toast.type}`}>
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
