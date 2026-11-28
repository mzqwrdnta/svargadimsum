import { buildWhatsAppUrl, resolveOutletPhone } from '@/lib/order';

export interface FrozenConfig {
  showInNav: boolean;
  comingSoon: boolean;
  navLabel: string;
  badgeText: string;
  title: string;
  subtitle: string;
  launchEstimate: string;
  whatsappText: string;
  features: string[];
}

export const DEFAULT_FROZEN_CONFIG: FrozenConfig = {
  showInNav: true,
  comingSoon: true,
  navLabel: 'Frozen',
  badgeText: 'Coming Soon',
  title: 'Svarga Dimsum Frozen',
  subtitle:
    'Segera hadir kemasan frozen vacuum pack agar kamu bisa menikmati kelezatan dimsum autentik Svarga hangat kapan saja di rumah.',
  launchEstimate: 'Segera Meluncur',
  whatsappText:
    'Halo Svarga Dimsum! Saya ingin didaftarkan untuk info ketersediaan & pre-order Dimsum Frozen ya.',
  features: [
    'Dibuat dari daging ayam & udang pilihan tanpa bahan pengawet',
    'Dikemas vacuum higienis & praktis, siap kukus hanya dalam 8 menit',
    'Lengkap dengan saus mentai creamy & chili oil racikan khas Svarga',
  ],
};

function cleanText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed || fallback;
}

export function normalizeFrozenConfig(raw: unknown): FrozenConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_FROZEN_CONFIG, features: [...DEFAULT_FROZEN_CONFIG.features] };
  }

  const obj = raw as Record<string, unknown>;
  const rawFeatures = Array.isArray(obj.features)
    ? obj.features
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 140))
        .slice(0, 6)
    : [];

  return {
    showInNav: obj.showInNav !== false,
    comingSoon: obj.comingSoon !== false,
    navLabel: cleanText(obj.navLabel, DEFAULT_FROZEN_CONFIG.navLabel, 24),
    badgeText: cleanText(obj.badgeText, DEFAULT_FROZEN_CONFIG.badgeText, 40),
    title: cleanText(obj.title, DEFAULT_FROZEN_CONFIG.title, 90),
    subtitle: cleanText(obj.subtitle, DEFAULT_FROZEN_CONFIG.subtitle, 320),
    launchEstimate: cleanText(obj.launchEstimate, DEFAULT_FROZEN_CONFIG.launchEstimate, 50),
    whatsappText: cleanText(obj.whatsappText, DEFAULT_FROZEN_CONFIG.whatsappText, 300),
    features: rawFeatures.length > 0 ? rawFeatures : [...DEFAULT_FROZEN_CONFIG.features],
  };
}

export function getFrozenDisplay(settingsObj: Record<string, unknown>): {
  config: FrozenConfig;
  waHref: string;
} {
  const config = normalizeFrozenConfig(settingsObj.frozen_config);
  const contactInfo = settingsObj.contact_info as { phone?: string } | undefined;
  const waPhone = resolveOutletPhone({ phone: contactInfo?.phone || '' });
  return {
    config,
    waHref: buildWhatsAppUrl(waPhone, config.whatsappText),
  };
}
