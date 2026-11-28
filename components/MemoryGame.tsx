'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { boardColumns } from '@/lib/game/config';
import './MemoryGame.css';

const PLAYER_KEY = 'svarga_player';

interface CardTheme {
  id: string;
  label: string;
  bg: string;
  emoji: string;
}

const CARD_THEMES: CardTheme[] = [
  { id: 'dumpling', label: 'Dimsum Ayam', bg: 'linear-gradient(145deg, #FF6B35, #FF8F5E)', emoji: '🥟' },
  { id: 'shrimp', label: 'Dimsum Udang', bg: 'linear-gradient(145deg, #F97316, #FB923C)', emoji: '🍤' },
  { id: 'sushi', label: 'Sushi Roll', bg: 'linear-gradient(145deg, #EC4899, #F472B6)', emoji: '🍣' },
  { id: 'onigiri', label: 'Nasi Kepal', bg: 'linear-gradient(145deg, #3B82F6, #60A5FA)', emoji: '🍙' },
  { id: 'oden', label: 'Bakso Kuah', bg: 'linear-gradient(145deg, #8B5CF6, #A78BFA)', emoji: '🍢' },
  { id: 'ramen', label: 'Mie Hangat', bg: 'linear-gradient(145deg, #EAB308, #FACC15)', emoji: '🍜' },
  { id: 'dango', label: 'Mochi Manis', bg: 'linear-gradient(145deg, #14B8A6, #2DD4BF)', emoji: '🍡' },
  { id: 'cracker', label: 'Pangsit Crispy', bg: 'linear-gradient(145deg, #EF4444, #F87171)', emoji: '🍘' },
];

type GameState = 'LOADING' | 'CLOSED' | 'WINNER_EXISTS' | 'ALREADY_PLAYED' | 'REGISTER' | 'PLAYING' | 'WON' | 'LOST';

export interface PublicGameConfig {
  difficulty: string;
  timer: number;
  lives: number;
  pairs: number;
  maxWinners: number;
  currentWinners: number;
  maxPlayers?: number;
  currentPlayers?: number;
}

export interface WinnerItem {
  nama: string;
  waktu?: string;
  voucher_code?: string;
}

export interface MemoryGameProps {
  initialStatus?: 'OPEN' | 'CLOSED' | 'WINNER_EXISTS';
  initialMessage?: string;
  initialConfig?: PublicGameConfig | null;
  initialTodayWinners?: WinnerItem[];
  adminWhatsapp?: string;
}

const CONFETTI_PIECES = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 23 + (i % 5) * 7) % 100}%`,
  delay: `${((i * 17) % 25) / 10}s`,
  duration: `${2.2 + ((i * 13) % 20) / 10}s`,
  color: ['#FF6B35', '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'][i % 7],
  size: `${6 + (i % 4) * 2}px`,
  round: i % 2 === 0,
}));

function playTone(enabled: boolean, kind: 'flip' | 'match' | 'mismatch' | 'win' | 'lose') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const beep = (freq: number, start: number, dur: number, type: OscillatorType = 'sine', gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(gainVal, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur);
    };

    if (kind === 'flip') beep(520, 0, 0.06, 'sine', 0.04);
    else if (kind === 'match') {
      beep(587.33, 0, 0.1, 'triangle', 0.08);
      beep(880, 0.08, 0.16, 'triangle', 0.09);
    } else if (kind === 'mismatch') {
      beep(240, 0, 0.12, 'sawtooth', 0.04);
    } else if (kind === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => beep(f, idx * 0.09, 0.22, 'triangle', 0.09));
    } else if (kind === 'lose') {
      beep(300, 0, 0.16, 'sawtooth', 0.05);
      beep(210, 0.15, 0.28, 'sawtooth', 0.05);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context restrictions
  }
}

export default function MemoryGame({
  initialStatus,
  initialMessage = '',
  initialConfig = null,
  initialTodayWinners = [],
  adminWhatsapp = '6285213963005',
}: MemoryGameProps) {
  const mappedInitialState: GameState =
    initialStatus === 'CLOSED'
      ? 'CLOSED'
      : initialStatus === 'WINNER_EXISTS'
        ? 'WINNER_EXISTS'
        : initialConfig
          ? 'REGISTER'
          : 'LOADING';

  const [gameState, setGameState] = useState<GameState>(mappedInitialState);
  const [formData, setFormData] = useState({ nama: '', whatsapp: '', kota: '', instagram: '' });
  const [formErrors, setFormErrors] = useState<{ nama?: string; whatsapp?: string; kota?: string; instagram?: string }>({});

  const [chances, setChances] = useState(initialConfig?.lives || 3);
  const [timer, setTimer] = useState(initialConfig?.timer || 45);
  const [moves, setMoves] = useState(0);
  const [roundNum, setRoundNum] = useState(1);
  const [soundOn, setSoundOn] = useState(true);
  const [result, setResult] = useState('');
  const [isRoundResetting, setIsRoundResetting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingWinDuration, setPendingWinDuration] = useState<number | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');
  const [cards, setCards] = useState<CardTheme[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [mismatchPair, setMismatchPair] = useState<number[]>([]);
  const [todayWinners, setTodayWinners] = useState<WinnerItem[]>(initialTodayWinners);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [gameConfig, setGameConfig] = useState<PublicGameConfig | null>(initialConfig);
  const [closedMessage, setClosedMessage] = useState(initialMessage);
  const [allWinners, setAllWinners] = useState<{ nama: string; waktu: string; voucher_code: string; tanggal: string }[]>([]);

  const chancesRef = useRef(initialConfig?.lives || 3);
  const timerRef = useRef(initialConfig?.timer || 45);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextRoundTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mismatchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flippedRef = useRef<number[]>([]);
  const matchedRef = useRef<number[]>([]);
  const isProcessingRef = useRef(false);
  const isRoundTransitionRef = useRef(false);
  const gameStateRef = useRef<GameState>(mappedInitialState);
  const gameConfigRef = useRef<PublicGameConfig | null>(initialConfig);
  const soundOnRef = useRef(true);
  const formDataRef = useRef(formData);
  const nextRoundRef = useRef<(config: PublicGameConfig | null) => void>(() => {});

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    gameConfigRef.current = gameConfig;
  }, [gameConfig]);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  const fetchWinners = useCallback(async () => {
    try {
      const res = await fetch('/api/game/winner');
      const data = await res.json();
      setTodayWinners(data.winners || []);
    } catch (err) {
      console.error('Winner fetch error:', err);
    }
  }, []);

  const fetchAllWinners = useCallback(async () => {
    try {
      const res = await fetch('/api/game/winners');
      const data = await res.json();
      setAllWinners(data.winners || []);
    } catch (err) {
      console.error('All winners fetch error:', err);
    }
  }, []);

  const savePlayer = (data: typeof formData) => {
    try { sessionStorage.setItem(PLAYER_KEY, JSON.stringify(data)); } catch {}
  };

  const getSavedPlayer = () => {
    try {
      const raw = sessionStorage.getItem(PLAYER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };

  const clearPlayer = () => {
    try { sessionStorage.removeItem(PLAYER_KEY); } catch {}
  };

  const reportLoss = useCallback(async (whatsapp: string) => {
    try {
      await fetch('/api/game/lose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsapp }),
      });
    } catch {
      // Best-effort status sync
    }
  }, []);

  const checkStatusBackground = useCallback(async (wa?: string) => {
    try {
      const url = wa ? `/api/game/status?wa=${encodeURIComponent(wa)}` : '/api/game/status';
      const res = await fetch(url);
      const data = await res.json();

      if (data.status === 'closed') {
        setGameState('CLOSED');
        setClosedMessage(data.message || 'Game sedang tidak aktif.');
      } else if (data.status === 'winner_exists') {
        setGameState('WINNER_EXISTS');
        setTodayWinners([{ nama: data.winner, waktu: data.waktu || '', voucher_code: '' }]);
      } else if (data.status === 'already_played') {
        setGameState('ALREADY_PLAYED');
      } else if (data.status === 'open') {
        setGameConfig({
          difficulty: data.difficulty || 'medium',
          timer: data.timer || 45,
          lives: data.lives || 3,
          pairs: data.pairs || 6,
          maxWinners: data.maxWinners || 1,
          currentWinners: data.currentWinners || 0,
          maxPlayers: data.maxPlayers,
          currentPlayers: data.currentPlayers,
        });
        setGameState('REGISTER');
      }

      fetchWinners();
    } catch (err) {
      console.error('Status check error:', err);
      if (gameStateRef.current === 'LOADING') {
        setGameState('REGISTER');
      }
    }
  }, [fetchWinners]);

  const buildCards = useCallback((pairs: number): CardTheme[] => {
    const count = Math.max(2, Math.min(pairs, CARD_THEMES.length));
    const selected = CARD_THEMES.slice(0, count);
    const doubled = [...selected, ...selected];
    for (let i = doubled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
    }
    return doubled;
  }, []);

  const startTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      if (isRoundTransitionRef.current || gameStateRef.current !== 'PLAYING') return;

      timerRef.current -= 1;
      setTimer(timerRef.current);

      if (timerRef.current > 0) return;

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (mismatchTimeoutRef.current) {
        clearTimeout(mismatchTimeoutRef.current);
        mismatchTimeoutRef.current = null;
      }

      chancesRef.current -= 1;
      setChances(chancesRef.current);

      if (chancesRef.current > 0) {
        isRoundTransitionRef.current = true;
        setIsRoundResetting(true);
        setMismatchPair([]);
        setResult(`⏰ Waktu habis! Sisa nyawa: ${chancesRef.current}. Ronde baru dimulai...`);
        playTone(soundOnRef.current, 'mismatch');

        if (nextRoundTimeoutRef.current) clearTimeout(nextRoundTimeoutRef.current);
        nextRoundTimeoutRef.current = setTimeout(() => {
          nextRoundTimeoutRef.current = null;
          setRoundNum((r) => r + 1);
          nextRoundRef.current(gameConfigRef.current);
        }, 1500);
      } else {
        playTone(soundOnRef.current, 'lose');
        setResult('Waktu & nyawa kamu telah habis untuk hari ini.');
        clearPlayer();
        void reportLoss(formDataRef.current.whatsapp);
        setGameState('LOST');
      }
    }, 1000);
  }, [reportLoss]);

  const resetGame = useCallback((config: PublicGameConfig | null) => {
    if (mismatchTimeoutRef.current) {
      clearTimeout(mismatchTimeoutRef.current);
      mismatchTimeoutRef.current = null;
    }
    if (nextRoundTimeoutRef.current) {
      clearTimeout(nextRoundTimeoutRef.current);
      nextRoundTimeoutRef.current = null;
    }

    flippedRef.current = [];
    matchedRef.current = [];
    isProcessingRef.current = false;
    isRoundTransitionRef.current = false;
    setIsRoundResetting(false);
    setFlipped([]);
    setMatched([]);
    setMismatchPair([]);
    setResult('');

    const gameTimer = config?.timer || 45;
    timerRef.current = gameTimer;
    setTimer(gameTimer);

    setCards(buildCards(config?.pairs || 6));
    startTimer();
  }, [buildCards, startTimer]);

  useEffect(() => {
    nextRoundRef.current = resetGame;
  }, [resetGame]);

  useEffect(() => {
    const saved = getSavedPlayer();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved?.whatsapp) setFormData(saved);
    void checkStatusBackground(saved?.whatsapp);
    void fetchAllWinners();

    const handleVisibilityChange = () => {
      if (gameStateRef.current !== 'PLAYING') return;
      if (document.hidden) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      } else if (!isRoundTransitionRef.current && timerRef.current > 0) {
        startTimer();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (nextRoundTimeoutRef.current) clearTimeout(nextRoundTimeoutRef.current);
      if (mismatchTimeoutRef.current) clearTimeout(mismatchTimeoutRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [checkStatusBackground, fetchAllWinners, startTimer]);

  const validateForm = () => {
    const errors: { nama?: string; whatsapp?: string; kota?: string; instagram?: string } = {};
    let isValid = true;

    const trimmedName = formData.nama.trim();
    if (!trimmedName) {
      errors.nama = 'Nama wajib diisi.';
      isValid = false;
    } else if (trimmedName.length < 2) {
      errors.nama = 'Nama minimal 2 karakter.';
      isValid = false;
    } else if (trimmedName.length > 50) {
      errors.nama = 'Nama maksimal 50 karakter.';
      isValid = false;
    } else if (/\d/.test(trimmedName)) {
      errors.nama = 'Nama tidak boleh mengandung angka.';
      isValid = false;
    }

    if (!formData.whatsapp) {
      errors.whatsapp = 'No. WhatsApp wajib diisi.';
      isValid = false;
    } else if (!/^(?:\+?62|0)8[0-9]{8,11}$/.test(formData.whatsapp.replace(/[\s.()-]/g, ''))) {
      errors.whatsapp = 'Format tidak valid. Gunakan 08, 62, atau +62. Min 10, Max 14 digit.';
      isValid = false;
    }

    if (formData.kota.trim().length === 1) {
      errors.kota = 'Kota minimal 2 karakter jika diisi.';
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleStartGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setResult('');

    let cleanedInstagram = formData.instagram.trim();
    if (cleanedInstagram.startsWith('@')) {
      cleanedInstagram = cleanedInstagram.substring(1);
      setFormData((prev) => ({ ...prev, instagram: cleanedInstagram }));
    }

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      setGameState('LOADING');
      const res = await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, nama: formData.nama.trim(), instagram: cleanedInstagram }),
      });
      const data = await res.json();

      if (data.success) {
        const config: PublicGameConfig = {
          difficulty: data.difficulty || 'medium',
          timer: data.timer || 45,
          lives: data.lives || 3,
          pairs: data.pairs || 6,
          maxWinners: gameConfig?.maxWinners || 1,
          currentWinners: gameConfig?.currentWinners || 0,
        };

        savePlayer({ ...formData, nama: formData.nama.trim(), instagram: cleanedInstagram });
        gameConfigRef.current = config;
        setGameConfig(config);
        setChances(config.lives);
        setTimer(config.timer);
        setMoves(0);
        setRoundNum(1);
        setPendingWinDuration(null);
        chancesRef.current = config.lives;
        timerRef.current = config.timer;
        gameStateRef.current = 'PLAYING';
        setGameState('PLAYING');
        setStartTime(Date.now());
        resetGame(config);
      } else {
        const reason = data.reason;
        if (reason === 'closed') {
          setClosedMessage(data.message);
          setGameState('CLOSED');
        } else if (reason === 'winner_exists') {
          setGameState('WINNER_EXISTS');
          void fetchWinners();
        } else if (reason === 'already_played') {
          setGameState('ALREADY_PLAYED');
        } else {
          setResult(data.message || 'Tidak dapat memulai permainan.');
          setGameState('REGISTER');
        }
      }
    } catch (err) {
      console.error('Start game error:', err);
      setResult('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setGameState('REGISTER');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitWin = useCallback(async (duration: number) => {
    setIsSubmitting(true);
    setResult('Memproses hadiah voucher...');
    try {
      const res = await fetch('/api/game/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: formDataRef.current.nama.trim(),
          whatsapp: formDataRef.current.whatsapp,
          duration,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (data.success) {
        playTone(soundOnRef.current, 'win');
        setPendingWinDuration(null);
        setVoucherCode(data.voucher);
        setGameState('WON');
        clearPlayer();
        setResult('🎉 Selamat! Kamu Menang!');
        void fetchWinners();
        void fetchAllWinners();
      } else if (res.status >= 500) {
        setPendingWinDuration(duration);
        setResult(data.message || 'Server sibuk. Klik tombol di bawah untuk kirim ulang klaim.');
      } else {
        playTone(soundOnRef.current, 'lose');
        setPendingWinDuration(null);
        setResult(data.message || 'Permintaan tidak dapat diproses.');
        clearPlayer();
        setGameState('LOST');
      }
    } catch (err) {
      console.error('Finish game error:', err);
      setPendingWinDuration(duration);
      setResult('Koneksi terputus saat mengklaim voucher. Tekan tombol coba lagi!');
    } finally {
      setIsSubmitting(false);
    }
  }, [fetchWinners, fetchAllWinners]);

  const flipCard = useCallback((index: number) => {
    if (
      isProcessingRef.current ||
      isRoundTransitionRef.current ||
      flippedRef.current.length >= 2 ||
      flippedRef.current.includes(index) ||
      matchedRef.current.includes(index) ||
      gameStateRef.current !== 'PLAYING'
    ) return;

    playTone(soundOnRef.current, 'flip');
    const newFlipped = [...flippedRef.current, index];
    flippedRef.current = newFlipped;
    setFlipped([...newFlipped]);

    if (newFlipped.length === 2) {
      isProcessingRef.current = true;
      setMoves((m) => m + 1);
      const [firstIdx, secondIdx] = newFlipped;
      const firstCard = cards[firstIdx];
      const secondCard = cards[secondIdx];

      if (firstCard && secondCard && firstCard.id === secondCard.id) {
        playTone(soundOnRef.current, 'match');
        const newMatched = [...matchedRef.current, firstIdx, secondIdx];
        matchedRef.current = newMatched;
        setMatched([...newMatched]);
        flippedRef.current = [];
        setFlipped([]);
        isProcessingRef.current = false;

        if (newMatched.length === cards.length) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          isProcessingRef.current = true;
          const duration = Math.max(0.1, (Date.now() - (startTime || Date.now())) / 1000);
          void submitWin(duration);
        }
      } else {
        playTone(soundOnRef.current, 'mismatch');
        setMismatchPair([firstIdx, secondIdx]);
        if (mismatchTimeoutRef.current) clearTimeout(mismatchTimeoutRef.current);
        mismatchTimeoutRef.current = setTimeout(() => {
          mismatchTimeoutRef.current = null;
          flippedRef.current = [];
          setFlipped([]);
          setMismatchPair([]);
          isProcessingRef.current = false;
        }, 700);
      }
    }
  }, [cards, startTime, submitWin]);

  const shareWhatsApp = () => {
    const cleanPhone = adminWhatsapp.replace(/\D/g, '') || '6285213963005';
    const waPhone = cleanPhone.startsWith('0') ? `62${cleanPhone.slice(1)}` : cleanPhone;
    const pesan = `Saya menang di Memory Game Svarga Dimsum! Kode voucher: ${voucherCode}`;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(pesan)}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyVoucher = async () => {
    try {
      await navigator.clipboard.writeText(voucherCode);
      setCopyFeedback('Kode voucher berhasil disalin!');
    } catch {
      setCopyFeedback('Gagal menyalin. Salin manual dari kode di atas.');
    }
    setTimeout(() => setCopyFeedback(''), 3000);
  };

  const getDifficultyLabel = (d: string) => {
    if (d === 'easy') return { label: 'Mudah', color: '#10b981', emoji: '🟢' };
    if (d === 'hard') return { label: 'Sulit', color: '#ef4444', emoji: '🔴' };
    return { label: 'Sedang', color: '#f59e0b', emoji: '🟡' };
  };

  const gridLayout = useMemo(
    () => boardColumns(gameConfig?.pairs || 6),
    [gameConfig?.pairs],
  );

  const renderContent = () => {
    switch (gameState) {
      case 'LOADING':
        return (
          <div className="game-message">
            <div className="game-spinner"></div>
            <p>Memuat data permainan...</p>
          </div>
        );

      case 'CLOSED':
        return (
          <div className="game-message">
            <div className="game-icon-circle" style={{ background: 'rgba(239,68,68,0.1)' }}>
              <i className="fas fa-lock" style={{ color: '#ef4444' }}></i>
            </div>
            <h3>Game Ditutup</h3>
            <p>{closedMessage}</p>
          </div>
        );

      case 'WINNER_EXISTS':
        return (
          <div className="game-message">
            <div className="game-icon-circle" style={{ background: 'rgba(245,158,11,0.1)' }}>
              <i className="fas fa-trophy" style={{ color: '#f59e0b' }}></i>
            </div>
            <h3>Sudah Ada Pemenang Hari Ini</h3>
            {todayWinners.map((w, i) => (
              <div key={i} className="winner-badge">
                <i className="fas fa-medal" style={{ color: '#FFD700' }}></i>
                <span>{w.nama}</span>
              </div>
            ))}
            <p>Kesempatanmu kembali terbuka besok!</p>
          </div>
        );

      case 'ALREADY_PLAYED':
        return (
          <div className="game-message">
            <div className="game-icon-circle" style={{ background: 'rgba(59,130,246,0.1)' }}>
              <i className="fas fa-user-check" style={{ color: '#3b82f6' }}></i>
            </div>
            <h3>Sudah Bermain</h3>
            <p>Kamu sudah menggunakan kesempatanmu hari ini. Coba lagi besok!</p>
          </div>
        );

      case 'REGISTER':
        return (
          <form className="register-form" onSubmit={handleStartGame}>
            <h3>Daftar untuk Bermain</h3>
            <p>Masukkan data diri kamu untuk mulai bermain dan mengklaim voucher.</p>
            {gameConfig && (
              <div className="game-info-bar">
                <div className="info-item">
                  <span className="info-label">Level</span>
                  <span className="info-value" style={{ color: getDifficultyLabel(gameConfig.difficulty).color }}>
                    {getDifficultyLabel(gameConfig.difficulty).emoji} {getDifficultyLabel(gameConfig.difficulty).label}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Kartu</span>
                  <span className="info-value">{gameConfig.pairs} Pasang</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Waktu</span>
                  <span className="info-value">{gameConfig.timer}s</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Pemenang</span>
                  <span className="info-value">{gameConfig.currentWinners}/{gameConfig.maxWinners}</span>
                </div>
              </div>
            )}
            {result && <div className="error-banner">{result}</div>}
            <div className="form-group">
              <label htmlFor="game-nama">Nama Lengkap</label>
              <input
                id="game-nama"
                type="text"
                placeholder="Contoh: Budi Santoso"
                value={formData.nama}
                onChange={(e) => {
                  setFormData({ ...formData, nama: e.target.value });
                  if (formErrors.nama) setFormErrors({ ...formErrors, nama: undefined });
                }}
              />
              {formErrors.nama && <div className="error-text">{formErrors.nama}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="game-wa">No. WhatsApp</label>
              <input
                id="game-wa"
                type="tel"
                inputMode="numeric"
                placeholder="Contoh: 08123456789"
                value={formData.whatsapp}
                onChange={(e) => {
                  setFormData({ ...formData, whatsapp: e.target.value.replace(/[\s.()-]/g, '') });
                  if (formErrors.whatsapp) setFormErrors({ ...formErrors, whatsapp: undefined });
                }}
              />
              {formErrors.whatsapp && <div className="error-text">{formErrors.whatsapp}</div>}
            </div>
            <div className="form-grid-2">
              <div className="form-group optional-field">
                <label htmlFor="game-kota">Kota</label>
                <input
                  id="game-kota"
                  type="text"
                  placeholder="Contoh: Depok"
                  value={formData.kota}
                  onChange={(e) => {
                    setFormData({ ...formData, kota: e.target.value });
                    if (formErrors.kota) setFormErrors({ ...formErrors, kota: undefined });
                  }}
                />
                {formErrors.kota && <div className="error-text">{formErrors.kota}</div>}
              </div>
              <div className="form-group optional-field">
                <label htmlFor="game-ig">Instagram</label>
                <input
                  id="game-ig"
                  type="text"
                  placeholder="@username"
                  value={formData.instagram}
                  onChange={(e) => {
                    setFormData({ ...formData, instagram: e.target.value });
                    if (formErrors.instagram) setFormErrors({ ...formErrors, instagram: undefined });
                  }}
                />
                {formErrors.instagram && <div className="error-text">{formErrors.instagram}</div>}
              </div>
            </div>
            <button
              type="submit"
              className="start-btn-modern"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Mempersiapkan Papan...' : 'Mulai Sekarang'}
            </button>
          </form>
        );

      case 'PLAYING': {
        const maxTime = gameConfig?.timer || 45;
        const timePercent = Math.max(0, Math.min(100, (timer / maxTime) * 100));
        const progressColor = timePercent > 50 ? '#10b981' : timePercent > 20 ? '#f59e0b' : '#ef4444';

        return (
          <div className="playing-stage">
            <div className="playing-toolbar">
              <span className="round-pill">
                Ronde {roundNum} • {moves} Langkah
              </span>
              <button
                type="button"
                className="sound-toggle-btn"
                onClick={() => setSoundOn((s) => !s)}
                aria-label={soundOn ? 'Matikan suara game' : 'Nyalakan suara game'}
                title={soundOn ? 'Suara Aktif' : 'Suara Mati'}
              >
                <i className={`fas ${soundOn ? 'fa-volume-up' : 'fa-volume-mute'}`} aria-hidden="true"></i>
                <span>{soundOn ? 'Suara' : 'Hening'}</span>
              </button>
            </div>

            <div className="game-stats">
              <div className="stat-box">
                <h5>Waktu</h5>
                <p className={timer <= 10 ? 'timer-warning' : ''} aria-live="off">{timer}s</p>
              </div>
              <div className="stat-box">
                <h5>Nyawa</h5>
                <p className="stat-lives" aria-label={`Sisa ${chances} nyawa`}>
                  {chances > 0
                    ? chances <= 5
                      ? '❤️'.repeat(chances)
                      : `❤️ ×${chances}`
                    : '💀'}
                </p>
              </div>
              <div className="stat-box">
                <h5>Pasangan</h5>
                <p>{matched.length / 2}<span className="stat-sub">/{gameConfig?.pairs || 6}</span></p>
              </div>
              <div className="stat-box">
                <h5>Level</h5>
                <p className="stat-level">{getDifficultyLabel(gameConfig?.difficulty || 'medium').emoji}</p>
              </div>
            </div>

            <div className="timer-progress-wrap">
              <div
                className="timer-progress-bar"
                style={{ width: `${timePercent}%`, backgroundColor: progressColor }}
              />
            </div>

            <div className="board-container">
              <div
                className={`game-grid-modern${isRoundResetting ? ' grid-paused' : ''}`}
                style={{
                  '--cols': gridLayout.cols,
                  '--cols-sm': gridLayout.colsSm,
                } as React.CSSProperties}
              >
                {cards.map((card, idx) => {
                  const isMatched = matched.includes(idx);
                  const isOpen = isMatched || flipped.includes(idx);
                  const isMismatch = mismatchPair.includes(idx);
                  const position = idx + 1;

                  return (
                    <button
                      key={`${roundNum}-${idx}`}
                      type="button"
                      className={`card-modern-3d${isOpen ? ' flipped' : ''}${isMatched ? ' matched' : ''}${isMismatch ? ' mismatch' : ''}`}
                      disabled={isOpen || isRoundResetting}
                      aria-label={
                        isMatched
                          ? `Kartu ${position} (${card.label}), sudah dicocokkan`
                          : isOpen
                            ? `Kartu ${position} (${card.label}), terbuka`
                            : `Kartu ${position}, tertutup. Pilih untuk membuka.`
                      }
                      onClick={() => flipCard(idx)}
                    >
                      <div className="card-inner">
                        <div className="card-front">
                          <span className="card-q" aria-hidden="true">?</span>
                        </div>
                        <div
                          className="card-back"
                          style={!isMatched ? { background: card.bg } : undefined}
                        >
                          <span className="card-emoji" aria-hidden="true">{card.emoji}</span>
                          {isMatched && (
                            <span className="card-check" aria-hidden="true">
                              <i className="fas fa-check"></i>
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="game-result-text" role="status" aria-live="polite">{result}</div>

            {pendingWinDuration !== null && (
              <button
                type="button"
                className="start-btn-modern"
                style={{ marginTop: '0.75rem' }}
                disabled={isSubmitting}
                onClick={() => void submitWin(pendingWinDuration)}
              >
                {isSubmitting ? 'Mengirim...' : 'Kirim Ulang Klaim Voucher'}
              </button>
            )}
          </div>
        );
      }

      case 'WON':
        return (
          <div className="win-content">
            <div className="confetti-container" aria-hidden="true">
              {CONFETTI_PIECES.map((piece, i) => (
                <div
                  key={i}
                  className="confetti"
                  style={{
                    left: piece.left,
                    animationDelay: piece.delay,
                    animationDuration: piece.duration,
                    background: piece.color,
                    width: piece.size,
                    height: piece.size,
                    borderRadius: piece.round ? '50%' : '2px',
                  }}
                />
              ))}
            </div>
            <h3>🎊 SELAMAT!</h3>
            <p>Kamu berhasil memenangkan voucher diskon dalam {moves} langkah!</p>
            <div className="voucher-box">
              <p>KODE VOUCHER KAMU:</p>
              <strong>{voucherCode}</strong>
              <button type="button" className="copy-btn" onClick={handleCopyVoucher}>
                <i className="fas fa-copy" aria-hidden="true"></i> Salin Kode
              </button>
              <div className="copy-feedback" role="status" aria-live="polite">{copyFeedback}</div>
            </div>
            <button type="button" className="wa-share-btn" onClick={shareWhatsApp}>
              <i className="fab fa-whatsapp"></i> Klaim via WhatsApp
            </button>
            <p className="voucher-note">Voucher berlaku hari ini. Screenshot dan kirim ke WhatsApp admin!</p>
          </div>
        );

      case 'LOST':
        return (
          <div className="game-message">
            <div className="game-icon-circle" style={{ background: 'rgba(239,68,68,0.1)' }}>
              <i className="fas fa-times-circle" style={{ color: '#ef4444' }}></i>
            </div>
            <h3>Yah, Belum Berhasil</h3>
            <p>{result || 'Waktu kamu habis atau nyawa telah habis.'}</p>
            <p>Jangan menyerah! Kesempatanmu terbuka lagi besok.</p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="memory-game-wrap">
      {renderContent()}

      {todayWinners.length > 0 && gameState !== 'PLAYING' && gameState !== 'WON' && (
        <div style={{ marginTop: '2rem', padding: '1.25rem 0 0', borderTop: '1px solid #eee', textAlign: 'center' }}>
          <p style={{ color: '#999', fontSize: '0.85rem', marginBottom: '8px' }}>Pemenang Hari Ini:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
            {todayWinners.map((w, i) => (
              <div key={i} className="winner-badge">
                <i className="fas fa-medal" style={{ color: '#FFD700' }}></i>
                <span>{w.nama}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {allWinners.length > 0 && gameState !== 'PLAYING' && (
        <div style={{ marginTop: '1.25rem', padding: '1.25rem 0 0', borderTop: '1px solid #eee' }}>
          <p style={{ color: '#999', fontSize: '0.85rem', marginBottom: '12px', textAlign: 'center' }}>Daftar Pemenang</p>
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {allWinners.map((w, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: i % 2 === 0 ? '#fafafa' : 'transparent', borderRadius: '8px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: '700', color: '#2B1717' }}>{w.nama}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#999', fontSize: '0.75rem' }}>
                  <span>{w.tanggal}</span>
                  <span style={{ fontFamily: 'monospace', color: '#10b981', fontWeight: '600' }}>{w.voucher_code}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
