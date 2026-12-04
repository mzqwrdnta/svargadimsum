export interface VictoryPersona {
  badge: string;
  title: string;
  subtitle: string;
  bubble: string;
}

export function formatPlayerHandle(rawInstagram: string | null | undefined): string | null {
  const cleaned = (rawInstagram || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^A-Za-z0-9._]/g, '');
  return cleaned ? `@${cleaned}` : null;
}

export function extractInstagramHandle(socialLinks: unknown, fallback = '@svarga.foodies'): string {
  if (!Array.isArray(socialLinks)) return fallback;
  const igItem = socialLinks.find((item) => {
    if (!item || typeof item !== 'object') return false;
    const rec = item as { name?: unknown; url?: unknown };
    return (
      String(rec.name || '').toLowerCase().includes('instagram') ||
      String(rec.url || '').toLowerCase().includes('instagram.com')
    );
  }) as { url?: unknown } | undefined;

  const url = String(igItem?.url || '').trim();
  const match = url.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  return match?.[1] ? `@${match[1]}` : fallback;
}

export function getVictoryPersona(
  moves: number,
  pairs: number,
  durationSeconds: number,
  livesLeft: number,
): VictoryPersona {
  const safePairs = Math.max(1, pairs);
  const efficiency = moves / safePairs;

  if (durationSeconds <= safePairs * 3.5 && efficiency <= 1.65) {
    return {
      badge: 'SECRET SPEEDRUN UNLOCKED',
      title: 'OTAK ENCER, PERUT LAPER!',
      subtitle: 'Ingatan secepat kilat, dimsum hangat langsung merapat.',
      bubble: 'Gokil! Mata elang apa radar dimsum nih?!',
    };
  }

  if (livesLeft <= 1) {
    return {
      badge: 'CLUTCH SURVIVOR',
      title: 'MENANG TIPIS, MENTAL BAJA!',
      subtitle: 'Nyawa tinggal seujung tusuk, tapi voucher tetap di peluk.',
      bubble: 'Hampir aja! Untung masih keburu nyocokin!',
    };
  }

  if (efficiency <= 2.1) {
    return {
      badge: 'EASTER EGG CHAMPION',
      title: 'PAKAR KARTU SVARGA!',
      subtitle: 'Bukan cuma jago ngemil, nyocokin dimsum juga paling stabil.',
      bubble: 'Mantap jiwa! Siap traktir siapa hari ini?',
    };
  }

  return {
    badge: 'DIMSUM QUEST CLEARED',
    title: 'RESMI JADI PEMENANG!',
    subtitle: 'Semua pasangan dimsum ketemu, hadiah diskon aman di saku.',
    bubble: 'Yeay menang! Jangan lupa tag aku ya!',
  };
}

export function truncateLabel(text: string, maxLen: number): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

export function buildInstagramCaption(opts: {
  playerName: string;
  moves: number;
  durationSeconds: number;
  brandIg: string;
}): string {
  const seconds = Math.max(1, Math.round(opts.durationSeconds * 10) / 10);
  return [
    `Baru aja buka secret winner card di Memory Game ${opts.brandIg}! 🥟🏆`,
    `Selesai dalam ${seconds} detik (${opts.moves} langkah) dan langsung dapet voucher diskon!`,
    `Berani adu cepat sama aku? Cobain main sekarang di https://svargadimsum.com/game 🔥`,
  ].join('\n');
}
