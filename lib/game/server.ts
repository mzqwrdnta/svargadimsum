import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  GAME_TIMEZONE,
  type GameSettings,
  getSchedule,
} from './config';

export {
  GAME_TIMEZONE,
  DEFAULT_GAME_SCHEDULE,
  DIFFICULTY_PRESETS,
  GAME_TIMER_RANGE,
  GAME_PAIRS_RANGE,
  GAME_LIVES_RANGE,
  MIN_SECONDS_PER_PAIR,
  minTimerForPairs,
  parseClock,
  formatClock,
  getSchedule,
  isGameActive,
  minSolveSeconds,
  resolveGameConfig,
  boardColumns,
  type GameSettings,
  type GameConfig,
} from './config';

export type GameIdentity = {
  nama: string;
  whatsapp: string;
  kota: string | null;
  instagram: string | null;
};

export type IdentityResult =
  | { ok: true; identity: GameIdentity }
  | { ok: false; message: string };

const wibFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: GAME_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function getWibClock(now: Date = new Date()) {
  const parts = wibFormatter.formatToParts(now);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const hour = Number(part('hour'));
  const minute = Number(part('minute'));

  return {
    dateKey: `${part('year')}-${part('month')}-${part('day')}`,
    timeKey: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    minutes: hour * 60 + minute,
  };
}

export function getWibDateKey(now: Date = new Date()): string {
  return getWibClock(now).dateKey;
}

export function isWithinSchedule(settings: GameSettings, now: Date = new Date()): boolean {
  const { start, end } = getSchedule(settings);
  const { minutes } = getWibClock(now);

  if (start === end) return true;
  if (start < end) return minutes >= start && minutes < end;
  return minutes >= start || minutes < end;
}

export function getGameClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured.');
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function readGameSettings(client: SupabaseClient): Promise<GameSettings> {
  const { data, error } = await client.from('game_settings').select('key, value');
  if (error) throw error;

  return (data ?? []).reduce<GameSettings>((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});
}

// Optional columns are added by task/migration_game_fix.sql. Probing once and
// caching the answer keeps a pending migration from breaking the whole game.
const columnSupport = new Map<string, Promise<Set<string>>>();

export async function getSupportedColumns(
  client: SupabaseClient,
  table: string,
  candidates: readonly string[]
): Promise<Set<string>> {
  const key = `${table}:${candidates.join(',')}`;
  const cached = columnSupport.get(key);
  if (cached) return cached;

  const probe = (async () => {
    const all = await client.from(table).select(candidates.join(', ')).limit(0);
    if (!all.error) return new Set(candidates);

    const supported = new Set<string>();
    for (const column of candidates) {
      const single = await client.from(table).select(column).limit(0);
      if (!single.error) supported.add(column);
    }

    const missing = candidates.filter((column) => !supported.has(column));
    if (missing.length > 0) {
      console.warn(
        `[game] table "${table}" is missing column(s): ${missing.join(', ')}. ` +
          'Apply task/migration_game_fix.sql in the Supabase SQL editor to store them.'
      );
    }

    return supported;
  })();

  columnSupport.set(key, probe);
  return probe;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();

  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    'Unknown'
  );
}

export function parseUserAgent(ua: string | null): {
  browser: string;
  os: string;
  deviceType: string;
} {
  if (!ua) return { browser: 'Unknown', os: 'Unknown', deviceType: 'desktop' };

  const browser = ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Edg')
      ? 'Edge'
      : ua.includes('Chrome')
        ? 'Chrome'
        : ua.includes('Safari')
          ? 'Safari'
          : 'Other';

  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac OS')
      ? 'macOS'
      : ua.includes('Linux')
        ? 'Linux'
        : ua.includes('Android')
          ? 'Android'
          : ua.includes('iPhone') || ua.includes('iPad')
            ? 'iOS'
            : 'Other';

  const deviceType = /Android|iPhone|iPad|iPod/i.test(ua)
    ? 'mobile'
    : /Tablet|iPad/i.test(ua)
      ? 'tablet'
      : 'desktop';

  return { browser, os, deviceType };
}

export function normalizeWhatsapp(raw: unknown): string {
  if (typeof raw !== 'string') return '';

  let value = raw.trim().replace(/[\s.()-]/g, '');
  if (value.startsWith('+')) value = value.slice(1);
  if (value.startsWith('62')) value = `0${value.slice(2)}`;

  return /^\d+$/.test(value) ? value : '';
}

export function whatsappVariants(whatsapp: string): string[] {
  const local = normalizeWhatsapp(whatsapp);
  if (!local) return [];

  const intl = `62${local.slice(1)}`;
  return Array.from(new Set([local, intl, `+${intl}`]));
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';

  return value
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function validateIdentity(payload: Record<string, unknown>): IdentityResult {
  const nama = sanitizeText(payload.nama, 50);
  if (nama.length < 2) {
    return { ok: false, message: 'Nama minimal 2 karakter.' };
  }
  if (/\d/.test(nama)) {
    return { ok: false, message: 'Nama tidak boleh mengandung angka.' };
  }

  const whatsapp = normalizeWhatsapp(payload.whatsapp);
  if (!/^08[0-9]{8,11}$/.test(whatsapp)) {
    return {
      ok: false,
      message: 'Format No. WhatsApp tidak valid. Gunakan 08, 62, atau +62.',
    };
  }

  const kota = sanitizeText(payload.kota, 50);
  if (kota.length === 1) {
    return { ok: false, message: 'Kota minimal 2 karakter jika diisi.' };
  }

  const instagram = sanitizeText(payload.instagram, 30)
    .replace(/^@+/, '')
    .replace(/[^A-Za-z0-9._]/g, '');

  return {
    ok: true,
    identity: {
      nama,
      whatsapp,
      kota: kota || null,
      instagram: instagram || null,
    },
  };
}
