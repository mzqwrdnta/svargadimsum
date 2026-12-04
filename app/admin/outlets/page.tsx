import { createClient } from '@/utils/supabase/server';
import { revalidatePath, updateTag } from 'next/cache';
import type { Outlet } from '@/lib/order';
import OutletList from './OutletList';
import { adminStyles } from '../styles';

function revalidateOutlets() {
  updateTag('outlets');
  revalidatePath('/admin/outlets');
  revalidatePath('/');
  revalidatePath('/outlet', 'layout');
}

export default async function OutletsPage() {
  const supabase = await createClient();
  const { data: outlets } = await supabase.from('outlets').select('*').order('sort_order', { ascending: true });

  async function deleteOutlet(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('outlets').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateOutlets();
    return { ok: true };
  }

  async function saveOutlet(formData: FormData): Promise<{ ok: boolean; item?: Outlet; error?: string }> {
    'use server';
    const supabaseServer = await createClient();
    const id = String(formData.get('id') || '').trim();
    const rawOrder = String(formData.get('sort_order') || '').trim();
    const sort_order = rawOrder !== '' && Number.isFinite(Number(rawOrder)) ? Math.max(0, Math.floor(Number(rawOrder))) : 0;

    const data = {
      slug: String(formData.get('slug') || '').trim().toLowerCase(),
      name: String(formData.get('name') || '').trim(),
      address: String(formData.get('address') || '').trim(),
      hours: String(formData.get('hours') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      map_url: String(formData.get('map_url') || '').trim(),
      image: String(formData.get('image') || '').trim(),
      description: String(formData.get('description') || '').trim(),
      is_active: formData.get('is_active') === 'on',
      sort_order,
    };

    if (id) {
      const { data: updated, error } = await supabaseServer
        .from('outlets')
        .update(data)
        .eq('id', id)
        .select('*')
        .single();
      if (error) return { ok: false, error: error.message };
      revalidateOutlets();
      return { ok: true, item: updated as Outlet };
    } else {
      const { data: inserted, error } = await supabaseServer
        .from('outlets')
        .insert(data)
        .select('*')
        .single();
      if (error) return { ok: false, error: error.message };
      revalidateOutlets();
      return { ok: true, item: inserted as Outlet };
    }
  }

  async function toggleOutletActive(id: string, nextActive: boolean) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer
      .from('outlets')
      .update({ is_active: nextActive })
      .eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateOutlets();
    return { ok: true };
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Outlets Management</h1>
            <p className="admin-page-subtitle">Kelola cabang outlet, nomor WhatsApp tujuan pesanan, alamat, dan jam operasional</p>
          </div>
        </div>
        <OutletList
          initialItems={(outlets as Outlet[]) || []}
          deleteOutlet={deleteOutlet}
          saveOutlet={saveOutlet}
          toggleOutletActive={toggleOutletActive}
        />
      </div>
    </>
  );
}
