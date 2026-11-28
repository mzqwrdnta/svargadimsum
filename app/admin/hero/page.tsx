import { createClient } from '@/utils/supabase/server';
import { revalidatePath, updateTag } from 'next/cache';
import HeroList from './HeroList';
import { adminStyles } from '../styles';

function revalidateHero() {
  updateTag('hero');
  revalidatePath('/admin/hero');
  revalidatePath('/');
}

export default async function HeroPage() {
  const supabase = await createClient();
  const { data: slides } = await supabase.from('hero_slides').select('*').order('sort_order', { ascending: true });

  async function deleteSlide(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('hero_slides').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateHero();
    return { ok: true };
  }

  async function saveSlide(formData: FormData) {
    'use server';
    const supabaseServer = await createClient();
    const id = String(formData.get('id') || '').trim();
    const data = {
      product_name: String(formData.get('product_name') || '').trim(),
      image: String(formData.get('image') || '').trim(),
      is_active: formData.get('is_active') === 'on',
      sort_order: parseInt(String(formData.get('sort_order') || '0'), 10) || 0,
    };
    if (id) {
      const { data: updated, error } = await supabaseServer.from('hero_slides').update(data).eq('id', id).select('*').single();
      if (error) return { ok: false, error: error.message };
      revalidateHero();
      return { ok: true, item: updated };
    } else {
      const { data: inserted, error } = await supabaseServer.from('hero_slides').insert(data).select('*').single();
      if (error) return { ok: false, error: error.message };
      revalidateHero();
      return { ok: true, item: inserted };
    }
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Hero Slides</h1>
            <p className="admin-page-subtitle">Kelola gambar dan urutan carousel pada bagian utama beranda</p>
          </div>
        </div>
        <HeroList initialItems={slides || []} deleteSlide={deleteSlide} saveSlide={saveSlide} />
      </div>
    </>
  );
}
