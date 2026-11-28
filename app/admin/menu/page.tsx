import { createClient } from '@/utils/supabase/server';
import { revalidatePath, updateTag } from 'next/cache';
import { mergeOrderedCategories } from '@/lib/data/public';
import type { MenuItem } from '@/lib/order';
import MenuList from './MenuList';
import { adminStyles } from '../styles';

function revalidateMenuEverywhere() {
  updateTag('menu');
  updateTag('settings');
  revalidatePath('/admin/menu');
  revalidatePath('/');
  revalidatePath('/menu');
  revalidatePath('/link');
}

export default async function MenuPage() {
  const supabase = await createClient();
  const [{ data: menuItems }, { data: categorySetting }] = await Promise.all([
    supabase
      .from('menu_items')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'menu_categories')
      .maybeSingle(),
  ]);

  const items = (menuItems as MenuItem[]) || [];
  const categories = mergeOrderedCategories(categorySetting?.value, items);

  async function deleteMenu(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('menu_items').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateMenuEverywhere();
    return { ok: true };
  }

  async function saveMenu(formData: FormData): Promise<{ ok: boolean; item?: MenuItem; error?: string }> {
    'use server';
    const supabaseServer = await createClient();
    const id = String(formData.get('id') || '').trim();
    const name = String(formData.get('name') || '').trim();
    const category = String(formData.get('category') || '').trim() || 'Mix';
    const price = parseInt(String(formData.get('price') || '0'), 10);
    const image = String(formData.get('image') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const is_best_seller = formData.get('is_best_seller') === 'on';
    const is_available = formData.get('is_available') === 'on';
    const rawSortOrder = String(formData.get('sort_order') || '').trim();

    let sort_order = 0;
    if (rawSortOrder !== '' && Number.isFinite(Number(rawSortOrder))) {
      sort_order = Math.max(0, Math.floor(Number(rawSortOrder)));
    } else if (!id) {
      const { data: maxRow } = await supabaseServer
        .from('menu_items')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle();
      sort_order = ((maxRow?.sort_order as number | null) ?? -1) + 1;
    }

    const payload = {
      name,
      category,
      price: Number.isFinite(price) ? Math.max(0, price) : 0,
      image,
      description,
      is_best_seller,
      is_available,
      ...(rawSortOrder !== '' || !id ? { sort_order } : {}),
    };

    let saved: MenuItem | null = null;
    if (id) {
      const { data, error } = await supabaseServer
        .from('menu_items')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error) return { ok: false, error: error.message };
      saved = data as MenuItem;
    } else {
      const { data, error } = await supabaseServer
        .from('menu_items')
        .insert(payload)
        .select('*')
        .single();
      if (error) return { ok: false, error: error.message };
      saved = data as MenuItem;
    }

    // Ensure the item's category is recorded in menu_categories
    const { data: catRow } = await supabaseServer
      .from('site_settings')
      .select('value')
      .eq('key', 'menu_categories')
      .maybeSingle();
    const currentCats = Array.isArray(catRow?.value)
      ? catRow.value.map((c: unknown) => String(c || '').trim()).filter(Boolean)
      : [];
    if (!currentCats.includes(category)) {
      const { data: allCats } = await supabaseServer.from('menu_items').select('category');
      const nextCats = mergeOrderedCategories([...currentCats, category], allCats || []);
      await supabaseServer
        .from('site_settings')
        .upsert({ key: 'menu_categories', value: nextCats }, { onConflict: 'key' });
    }

    revalidateMenuEverywhere();
    return { ok: true, item: saved };
  }

  async function toggleMenuFlag(
    id: string,
    field: 'is_best_seller' | 'is_available',
    value: boolean,
  ) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer
      .from('menu_items')
      .update({ [field]: value })
      .eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateMenuEverywhere();
    return { ok: true };
  }

  async function reorderMenu(orderedIds: string[]) {
    'use server';
    const supabaseServer = await createClient();
    const results = await Promise.all(
      orderedIds.map((itemId, index) =>
        supabaseServer
          .from('menu_items')
          .update({ sort_order: index })
          .eq('id', itemId),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) return { ok: false, error: failed.error.message };
    revalidateMenuEverywhere();
    return { ok: true };
  }

  async function saveCategories(nextCategories: string[]) {
    'use server';
    const cleaned = Array.from(
      new Set(nextCategories.map((c) => c.trim()).filter(Boolean)),
    );
    const supabaseServer = await createClient();
    const { error } = await supabaseServer
      .from('site_settings')
      .upsert({ key: 'menu_categories', value: cleaned }, { onConflict: 'key' });
    if (error) return { ok: false, error: error.message };
    revalidateMenuEverywhere();
    return { ok: true, categories: cleaned };
  }

  async function renameCategory(oldName: string, newName: string) {
    'use server';
    const trimmedOld = oldName.trim();
    const trimmedNew = newName.trim();
    if (!trimmedOld || !trimmedNew) return { ok: false, error: 'Nama kategori tidak valid.' };

    const supabaseServer = await createClient();
    const { error: updateItemsError } = await supabaseServer
      .from('menu_items')
      .update({ category: trimmedNew })
      .eq('category', trimmedOld);
    if (updateItemsError) return { ok: false, error: updateItemsError.message };

    const { data: catRow } = await supabaseServer
      .from('site_settings')
      .select('value')
      .eq('key', 'menu_categories')
      .maybeSingle();
    const { data: allItems } = await supabaseServer.from('menu_items').select('category');
    const existing = mergeOrderedCategories(catRow?.value, allItems || []);
    const nextCats = Array.from(
      new Set(existing.map((c) => (c === trimmedOld ? trimmedNew : c))),
    );

    await supabaseServer
      .from('site_settings')
      .upsert({ key: 'menu_categories', value: nextCats }, { onConflict: 'key' });

    revalidateMenuEverywhere();
    return { ok: true, categories: nextCats };
  }

  async function deleteCategory(name: string, reassignTo?: string) {
    'use server';
    const target = name.trim();
    if (!target) return { ok: false, error: 'Kategori tidak valid.' };

    const supabaseServer = await createClient();
    const { count } = await supabaseServer
      .from('menu_items')
      .select('*', { count: 'exact', head: true })
      .eq('category', target);

    if ((count ?? 0) > 0) {
      const replacement = (reassignTo || '').trim();
      if (!replacement || replacement === target) {
        return { ok: false, error: 'Pilih kategori pengganti untuk menu yang masih memakai kategori ini.' };
      }
      const { error: moveError } = await supabaseServer
        .from('menu_items')
        .update({ category: replacement })
        .eq('category', target);
      if (moveError) return { ok: false, error: moveError.message };
    }

    const { data: catRow } = await supabaseServer
      .from('site_settings')
      .select('value')
      .eq('key', 'menu_categories')
      .maybeSingle();
    const { data: allItems } = await supabaseServer.from('menu_items').select('category');
    const nextCats = mergeOrderedCategories(catRow?.value, allItems || []).filter((c) => c !== target);

    await supabaseServer
      .from('site_settings')
      .upsert({ key: 'menu_categories', value: nextCats }, { onConflict: 'key' });

    revalidateMenuEverywhere();
    return { ok: true, categories: nextCats };
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Menu & Kategori</h1>
            <p className="admin-page-subtitle">
              Tarik baris menu untuk mengubah urutan secara bebas, kelola kategori, stok, dan best seller
            </p>
          </div>
        </div>
        <MenuList
          initialItems={items}
          initialCategories={categories}
          deleteMenu={deleteMenu}
          saveMenu={saveMenu}
          toggleMenuFlag={toggleMenuFlag}
          reorderMenu={reorderMenu}
          saveCategories={saveCategories}
          renameCategory={renameCategory}
          deleteCategory={deleteCategory}
        />
      </div>
    </>
  );
}
