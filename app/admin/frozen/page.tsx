import { createClient } from '@/utils/supabase/server';
import { revalidatePath, updateTag } from 'next/cache';
import { adminStyles } from '../styles';
import { normalizeFrozenConfig, type FrozenConfig } from '@/lib/frozen';
import FrozenSettingsClient from './FrozenSettingsClient';

export default async function AdminFrozenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'frozen_config')
    .maybeSingle();

  const initialConfig = normalizeFrozenConfig(data?.value);

  async function saveFrozenConfig(payload: FrozenConfig) {
    'use server';
    const normalized = normalizeFrozenConfig(payload);
    const supabaseServer = await createClient();
    const { error } = await supabaseServer
      .from('site_settings')
      .upsert({ key: 'frozen_config', value: normalized }, { onConflict: 'key' });

    if (error) {
      return { ok: false, error: error.message };
    }

    updateTag('settings');
    revalidatePath('/admin/frozen');
    revalidatePath('/frozen');
    revalidatePath('/', 'layout');
    return { ok: true, config: normalized };
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Frozen Page</h1>
            <p className="admin-page-subtitle">
              Kelola visibilitas menu navigasi Frozen dan konten halaman Coming Soon
            </p>
          </div>
        </div>

        <FrozenSettingsClient
          initialConfig={initialConfig}
          saveFrozenConfig={saveFrozenConfig}
        />
      </div>
    </>
  );
}
