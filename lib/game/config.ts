export const GAME_TIMEZONE = 'Asia/Jakarta';

export type GameSettings = Record<string, string>;

export type GameConfig = {
  difficulty: string;
  timer: number;
  lives: number;
  pairs: number;
  maxWinners: number;
  maxPlayers: number;
  maxPlaysPerIp: number;
};

export const DEFAULT_GAME_SCHEDULE = {
  start: '13:00',
  end: '17:00',
} as const;

export const DIFFICULTY_PRESETS: Record<string, { pairs: number; timer: number; label: string }> = {
  easy: { pairs: 4, timer: 60, label: 'Mudah' },
  medium: { pairs: 6, timer: 45, label: 'Sedang' },
  hard: { pairs: 8, timer: 30, label: 'Sulit' },
};

// Bounds are shared between admin UI, /game page, and server validation.
export const GAME_TIMER_RANGE = { min: 10, max: 120 } as const;
export const GAME_PAIRS_RANGE = { min: 2, max: 8 } as const;
export const GAME_LIVES_RANGE = { min: 1, max: 10 } as const;

// Fastest plausible pace per pair (seconds). Shared by timer floor & anti-cheat.
export const MIN_SECONDS_PER_PAIR = 2.5;

export function minTimerForPairs(pairs: number): number {
  return Math.ceil(pairs * MIN_SECONDS_PER_PAIR);
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function parseClock(value: string | undefined, fallback: number): number {
  if (!value) return fallback;

  const match = value.trim().match(/^(\d{1,2})(?::(\d{1,2}))?$/);
  if (!match) return fallback;

  const hour = Number(match[1]);
  const minute = Number(match[2] ?? '0');
  if (hour > 23 || minute > 59) return fallback;

  return hour * 60 + minute;
}

export function formatClock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function getSchedule(settings: GameSettings) {
  const start = parseClock(settings.game_start_hour, 13 * 60);
  const end = parseClock(settings.game_end_hour, 17 * 60);
  return { start, end };
}

export function isGameActive(settings: GameSettings): boolean {
  return settings.game_active === 'true';
}

export function minSolveSeconds(config: Pick<GameConfig, 'pairs' | 'timer'>): number {
  return Math.max(3, Math.min(config.pairs * MIN_SECONDS_PER_PAIR, config.timer));
}

export function resolveGameConfig(settings: GameSettings): GameConfig {
  const difficulty = settings.game_difficulty in DIFFICULTY_PRESETS
    ? settings.game_difficulty
    : 'medium';

  const preset = DIFFICULTY_PRESETS[difficulty]!;

  const pairs = clampInt(
    settings.game_pairs,
    GAME_PAIRS_RANGE.min,
    GAME_PAIRS_RANGE.max,
    preset.pairs,
  );

  const requestedTimer = clampInt(
    settings.game_timer,
    GAME_TIMER_RANGE.min,
    GAME_TIMER_RANGE.max,
    preset.timer,
  );

  const timer = Math.max(requestedTimer, minTimerForPairs(pairs));

  return {
    difficulty,
    timer,
    lives: clampInt(
      settings.game_lives,
      GAME_LIVES_RANGE.min,
      GAME_LIVES_RANGE.max,
      3,
    ),
    pairs,
    maxWinners: clampInt(settings.game_max_winners, 1, 100, 1),
    maxPlayers: clampInt(settings.game_max_players, 1, 100000, 500),
    maxPlaysPerIp: clampInt(settings.game_max_plays_per_ip, 1, 100, 5),
  };
}

/**
 * Balanced responsive grid column count for every pair setting (2..8 pairs = 4..16 cards).
 * Avoids awkward 1-card orphan rows on both desktop and mobile screens.
 */
export function boardColumns(pairs: number): { cols: number; colsSm: number } {
  const safePairs = clampInt(pairs, GAME_PAIRS_RANGE.min, GAME_PAIRS_RANGE.max, 6);
  if (safePairs <= 2) return { cols: 2, colsSm: 2 }; // 4 cards -> 2x2
  if (safePairs === 3) return { cols: 3, colsSm: 3 }; // 6 cards -> 3x2
  if (safePairs === 4) return { cols: 4, colsSm: 4 }; // 8 cards -> 4x2
  if (safePairs === 5) return { cols: 5, colsSm: 2 }; // 10 cards -> 5x2 desktop, 2x5 mobile
  if (safePairs === 6) return { cols: 4, colsSm: 3 }; // 12 cards -> 4x3 desktop, 3x4 mobile
  if (safePairs === 7) return { cols: 4, colsSm: 4 }; // 14 cards -> 4 cols (4+4+4+2)
  return { cols: 4, colsSm: 4 }; // 16 cards -> 4x4 desktop & mobile
}
