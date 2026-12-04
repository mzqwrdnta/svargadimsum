'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { boardColumns } from '@/lib/game/config';
import VictoryShareCard from './VictoryShareCard';
import './MemoryGame.css';

const PLAYER_KEY = 'svarga_player';

interface CardTheme {
  id: string;
  label: string;
  image: string;
}

const CARD_THEMES: CardTheme[] = [
  { id: 'mentai-foil', label: 'Dimsum Mentai', image: '/img/dimsum_mentai.png' },
  { id: 'dimsum-ori', label: 'Dimsum Original', image: '/img/dimsum_ori.png' },
  { id: 'dumpling-chili', label: 'Dumpling Chili', image: '/img/Dumpling.png' },
  { id: 'mentai-nori', label: 'Mentai Nori', image: '/img/DimsumMentai.jpeg' },
  { id: 'dimsum-spesial', label: 'Dimsum Spesial', image: '/img/Dimsum.jpeg' },
  { id: 'dumpling-keju', label: 'Dumpling Keju', image: '/img/DumplingIkan.jpeg' },
  { id: 'wonton-pedas', label: 'Wonton Pedas', image: '/img/dumpling-ayam.jpeg' },
  { id: 'gyoza-kuah', label: 'Gyoza Chili Oil', image: '/img/dumpling-ikan.jpeg' },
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
  brandInstagram?: string;
}

const CONFETTI_PIECES = Array.from({ length: 32 }, (_, i) => ({
  left: `${(i * 23 + (i % 5) * 7) % 100}%`,
  delay: `${((i * 17) % 22) / 10}s`,
  duration: `${2.2 + ((i * 13) % 18) / 10}s`,
  color: ['#b95735', '#ff6b35', '#d97706', '#16a34a', '#2b1717', '#eab308'][i % 6],
  size: `${6 + (i % 3) * 2}px`,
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
  brandInstagram = '@svarga.foodies',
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
  const [statusTone, setStatusTone] = useState<'neutral' | 'match' | 'warn'>('neutral');
  const [isRoundResetting, setIsRoundResetting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingWinDuration, setPendingWinDuration] = useState<number | null>(null);
  const [winDuration, setWinDuration] = useState(0);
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

  // Preload dimsum card images so card flips never flash blank during timed play.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sources = ['/img/maskot2.png', ...CARD_THEMES.map((theme) => theme.image)];
    for (const src of sources) {
      const img = new window.Image();
      img.src = src;
    }
  }, []);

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
        setStatusTone('warn');
        setResult(`Waktu habis! Sisa nyawa: ${chancesRef.current}. Ronde baru dimulai...`);
        playTone(soundOnRef.current, 'mismatch');

        if (nextRoundTimeoutRef.current) clearTimeout(nextRoundTimeoutRef.current);
        nextRoundTimeoutRef.current = setTimeout(() => {
          nextRoundTimeoutRef.current = null;
          setRoundNum((r) => r + 1);
          nextRoundRef.current(gameConfigRef.current);
        }, 1500);
      } else {
        playTone(soundOnRef.current, 'lose');
        setStatusTone('warn');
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
    setStatusTone('neutral');
    setResult('Pilih dua kartu untuk mencari pasangan yang sama.');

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
        setWinDuration(0);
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
    setStatusTone('match');
    setResult('Semua pasangan cocok! Memproses hadiah voucher...');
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
        setWinDuration(duration);
        setVoucherCode(data.voucher);
        setGameState('WON');
        clearPlayer();
        setResult('Selamat! Kamu Menang!');
        void fetchWinners();
        void fetchAllWinners();
      } else if (res.status >= 500) {
        setPendingWinDuration(duration);
        setStatusTone('warn');
        setResult(data.message || 'Server sibuk. Klik tombol di bawah untuk kirim ulang klaim.');
      } else {
        playTone(soundOnRef.current, 'lose');
        setPendingWinDuration(null);
        setStatusTone('warn');
        setResult(data.message || 'Permintaan tidak dapat diproses.');
        clearPlayer();
        setGameState('LOST');
      }
    } catch (err) {
      console.error('Finish game error:', err);
      setPendingWinDuration(duration);
      setStatusTone('warn');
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
        setStatusTone('match');
        setResult(`Cocok! Pasangan ${firstCard.label} terbuka.`);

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
        setStatusTone('warn');
        setResult('Belum cocok — ingat posisinya ya.');
        if (mismatchTimeoutRef.current) clearTimeout(mismatchTimeoutRef.current);
        mismatchTimeoutRef.current = setTimeout(() => {
          mismatchTimeoutRef.current = null;
          flippedRef.current = [];
          setFlipped([]);
          setMismatchPair([]);
          isProcessingRef.current = false;
        }, 550);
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
    if (d === 'easy') return { label: 'Mudah', color: '#15803d' };
    if (d === 'hard') return { label: 'Sulit', color: '#b91c1c' };
    return { label: 'Sedang', color: '#b45309' };
  };

  const gridLayout = useMemo(
    () => boardColumns(gameConfig?.pairs || 6),
    [gameConfig?.pairs],
  );

  const discoveredPairs = useMemo(() => {
    const seen = new Set<string>();
    const list: CardTheme[] = [];
    for (const idx of matched) {
      const card = cards[idx];
      if (card && !seen.has(card.id)) {
        seen.add(card.id);
        list.push(card);
      }
    }
    return list;
  }, [matched, cards]);

  const totalLives = gameConfig?.lives || 3;
  const totalPairs = gameConfig?.pairs || 6;

  const renderContent = () => {
    switch (gameState) {
      case 'LOADING':
        return (
          <div className="game-message">
            <div className="game-spinner" />
            <p>Memuat arena permainan...</p>
          </div>
        );

      case 'CLOSED':
        return (
          <div className="game-message">
            <div className="game-icon-circle is-closed">
              <i className="fas fa-lock" aria-hidden="true" />
            </div>
            <h3>Game Sedang Tutup</h3>
            <p>{closedMessage}</p>
          </div>
        );

      case 'WINNER_EXISTS':
        return (
          <div className="game-message">
            <div className="game-icon-circle is-winner">
              <i className="fas fa-trophy" aria-hidden="true" />
            </div>
            <h3>Kuota Pemenang Hari Ini Terpenuhi</h3>
            <div className="winner-badges-row">
              {todayWinners.map((w, i) => (
                <div key={i} className="winner-badge">
                  <i className="fas fa-medal" aria-hidden="true" />
                  <span>{w.nama}</span>
                </div>
              ))}
            </div>
            <p>Terima kasih sudah mampir! Kesempatan bermain dibuka lagi besok.</p>
          </div>
        );

      case 'ALREADY_PLAYED':
        return (
          <div className="game-message">
            <div className="game-icon-circle is-played">
              <i className="fas fa-user-check" aria-hidden="true" />
            </div>
            <h3>Kesempatan Hari Ini Sudah Terpakai</h3>
            <p>Setiap nomor WhatsApp memiliki 1 kesempatan per hari. Yuk coba lagi besok!</p>
          </div>
        );

      case 'REGISTER': {
        const diff = getDifficultyLabel(gameConfig?.difficulty || 'medium');
        return (
          <form className="register-form" onSubmit={handleStartGame}>
            <div className="register-head">
              <span className="register-eyebrow">Pendaftaran Pemain</span>
              <h3>Isi Data &amp; Mulai Bermain</h3>
              <p>Cocokkan semua pasangan kartu dimsum sebelum waktu habis untuk mengklaim voucher.</p>
            </div>

            {gameConfig && (
              <div className="game-info-bar">
                <div className="info-item">
                  <span className="info-label">Level</span>
                  <span className="info-value" style={{ color: diff.color }}>{diff.label}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Pasangan</span>
                  <span className="info-value">{gameConfig.pairs} Pasang</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Durasi</span>
                  <span className="info-value">{gameConfig.timer} detik</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Pemenang</span>
                  <span className="info-value">{gameConfig.currentWinners}/{gameConfig.maxWinners}</span>
                </div>
              </div>
            )}

            {result && <div className="error-banner" role="alert">{result}</div>}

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
              {isSubmitting ? 'Mempersiapkan Kartu...' : 'Mulai Tantangan'}
              <i className="fas fa-arrow-right" aria-hidden="true" />
            </button>
          </form>
        );
      }

      case 'PLAYING': {
        const maxTime = gameConfig?.timer || 45;
        const timePercent = Math.max(0, Math.min(100, (timer / maxTime) * 100));
        const progressColor = timePercent > 50 ? '#16a34a' : timePercent > 20 ? '#d97706' : '#dc2626';

        return (
          <div className="playing-stage">
            <div className="playing-toolbar">
              <div className="toolbar-pills">
                <span className="round-pill">Ronde {roundNum}</span>
                <span className="moves-pill">{moves} Langkah</span>
              </div>
              <button
                type="button"
                className={`sound-toggle-btn ${soundOn ? 'is-on' : ''}`}
                onClick={() => setSoundOn((s) => !s)}
                aria-label={soundOn ? 'Matikan suara game' : 'Nyalakan suara game'}
                title={soundOn ? 'Suara Aktif' : 'Suara Mati'}
              >
                <i className={`fas ${soundOn ? 'fa-volume-up' : 'fa-volume-mute'}`} aria-hidden="true" />
                <span>{soundOn ? 'Suara Aktif' : 'Hening'}</span>
              </button>
            </div>

            <div className="game-hud">
              <div className="game-stats">
                <div className="stat-box">
                  <h5>Sisa Waktu</h5>
                  <p className={`stat-timer ${timer <= 10 ? 'timer-warning' : ''}`} aria-live="off">
                    {timer}s
                  </p>
                </div>
                <div className="stat-box">
                  <h5>Nyawa</h5>
                  <div className="stat-lives" aria-label={`Sisa ${chances} dari ${totalLives} nyawa`}>
                    {totalLives <= 5 ? (
                      Array.from({ length: totalLives }, (_, i) => (
                        <i
                          key={i}
                          className={`fas fa-heart life-heart ${i < chances ? 'is-alive' : 'is-spent'}`}
                          aria-hidden="true"
                        />
                      ))
                    ) : (
                      <span className="lives-compact">
                        <i className="fas fa-heart life-heart is-alive" aria-hidden="true" /> ×{chances}
                      </span>
                    )}
                  </div>
                </div>
                <div className="stat-box">
                  <h5>Pasangan</h5>
                  <p className="stat-pairs">
                    {discoveredPairs.length}
                    <span className="stat-sub">/{totalPairs}</span>
                  </p>
                </div>
                <div className="stat-box">
                  <h5>Level</h5>
                  <p className="stat-level">{getDifficultyLabel(gameConfig?.difficulty || 'medium').label}</p>
                </div>
              </div>

              <div className="timer-progress-wrap" aria-hidden="true">
                <div
                  className="timer-progress-bar"
                  style={{ width: `${timePercent}%`, backgroundColor: progressColor }}
                />
              </div>
            </div>

            <div className="board-surface">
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
                          ? `Kartu ${position} (${card.label}), pasangan sudah ditemukan dan terbuka`
                          : isOpen
                            ? `Kartu ${position} (${card.label}), terbuka`
                            : `Kartu ${position}, tertutup. Pilih untuk membuka.`
                      }
                      onClick={() => flipCard(idx)}
                    >
                      <div className="card-inner">
                        <div className="card-front">
                          <div className="card-front-frame">
                            <img
                              src="/img/maskot2.png"
                              alt=""
                              aria-hidden="true"
                              className="card-front-emblem"
                            />
                            <span className="card-front-brand" aria-hidden="true">SVARGA</span>
                          </div>
                        </div>

                        <div className="card-back">
                          <div className="card-photo-wrap">
                            <img
                              src={card.image}
                              alt={card.label}
                              className="card-photo"
                              draggable={false}
                            />
                            {isMatched && (
                              <span className="card-check" aria-hidden="true">
                                <i className="fas fa-check" />
                              </span>
                            )}
                          </div>
                          <div className="card-caption">
                            <span>{card.label}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`game-result-pill tone-${statusTone}`} role="status" aria-live="polite">
              {result}
            </div>

            <div className="discovered-tray" aria-label="Daftar pasangan kartu yang sudah terbuka">
              <div className="discovered-tray-head">
                <span>
                  <i className="fas fa-layer-group" aria-hidden="true" />
                  Kartu Sudah Terbuka
                </span>
                <strong>{discoveredPairs.length} / {totalPairs} Pasang</strong>
              </div>
              <div className="discovered-slots">
                {Array.from({ length: totalPairs }, (_, slotIdx) => {
                  const found = discoveredPairs[slotIdx];
                  if (found) {
                    return (
                      <div key={found.id} className="discovered-chip is-found">
                        <img src={found.image} alt={found.label} className="discovered-chip-img" />
                        <span className="discovered-chip-name">{found.label}</span>
                        <span className="discovered-chip-badge" aria-hidden="true">
                          <i className="fas fa-check" />
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div key={`empty-${slotIdx}`} className="discovered-chip is-empty" aria-hidden="true">
                      <span className="discovered-chip-q">?</span>
                      <span className="discovered-chip-name">Belum terbuka</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {pendingWinDuration !== null && (
              <button
                type="button"
                className="start-btn-modern"
                style={{ marginTop: '0.85rem' }}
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
            <div className="win-badge-pill">
              <i className="fas fa-trophy" aria-hidden="true" />
              Selesai dalam {moves} langkah
            </div>
            <h3>Selamat! Kamu Menang</h3>
            <p>Tunjukkan kode voucher di bawah ini saat memesan via WhatsApp atau langsung di outlet.</p>
            <div className="voucher-box">
              <p>KODE VOUCHER KAMU</p>
              <strong>{voucherCode}</strong>
              <button type="button" className="copy-btn" onClick={handleCopyVoucher}>
                <i className="fas fa-copy" aria-hidden="true" /> Salin Kode
              </button>
              <div className="copy-feedback" role="status" aria-live="polite">{copyFeedback}</div>
            </div>
            <button type="button" className="wa-share-btn" onClick={shareWhatsApp}>
              <i className="fab fa-whatsapp" aria-hidden="true" /> Klaim via WhatsApp
            </button>
            <p className="voucher-note">Voucher berlaku hari ini. Screenshot layar ini sebagai cadangan.</p>

            <VictoryShareCard
              playerName={formData.nama.trim()}
              playerInstagram={formData.instagram}
              playerCity={formData.kota}
              moves={moves}
              pairs={totalPairs}
              durationSeconds={winDuration || Math.max(1, (gameConfig?.timer || 45) - timer)}
              livesLeft={chances}
              totalLives={totalLives}
              brandIg={brandInstagram}
              matchedCards={discoveredPairs}
            />
          </div>
        );

      case 'LOST':
        return (
          <div className="game-message">
            <div className="game-icon-circle is-closed">
              <i className="fas fa-clock" aria-hidden="true" />
            </div>
            <h3>Kesempatan Kali Ini Habis</h3>
            <p>{result || 'Waktu kamu habis atau nyawa telah habis.'}</p>
            <p>Jangan khawatir, kesempatan bermain akan terbuka kembali besok.</p>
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
        <div className="winners-footer-block">
          <p className="winners-footer-title">Pemenang Hari Ini</p>
          <div className="winner-badges-row">
            {todayWinners.map((w, i) => (
              <div key={i} className="winner-badge">
                <i className="fas fa-medal" aria-hidden="true" />
                <span>{w.nama}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {allWinners.length > 0 && gameState !== 'PLAYING' && (
        <div className="winners-history-block">
          <p className="winners-footer-title">Riwayat Pemenang Terbaru</p>
          <div className="winners-history-list">
            {allWinners.map((w, i) => (
              <div key={i} className="winners-history-row">
                <span className="winners-history-name">{w.nama}</span>
                <div className="winners-history-meta">
                  <span>{w.tanggal}</span>
                  <span className="winners-history-code">{w.voucher_code}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
