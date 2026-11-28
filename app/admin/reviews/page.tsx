import { createClient } from '@/utils/supabase/server';
import { revalidatePath, updateTag } from 'next/cache';
import ReviewList from './ReviewList';
import { adminStyles } from '../styles';

function revalidateReviews() {
  updateTag('reviews');
  revalidatePath('/admin/reviews');
  revalidatePath('/');
  revalidatePath('/testimoni');
}

export default async function ReviewsPage() {
  const supabase = await createClient();
  const { data: reviews } = await supabase.from('reviews').select('*').order('created_at', { ascending: false });

  async function deleteReview(id: string) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('reviews').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateReviews();
    return { ok: true };
  }

  async function toggleVisibility(id: string, currentStatus: boolean) {
    'use server';
    const supabaseServer = await createClient();
    const { error } = await supabaseServer.from('reviews').update({ is_visible: !currentStatus }).eq('id', id);
    if (error) return { ok: false, error: error.message };
    revalidateReviews();
    return { ok: true };
  }

  return (
    <>
      <style>{adminStyles}</style>
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Reviews &amp; Testimonials</h1>
            <p className="admin-page-subtitle">Moderasi ulasan pelanggan yang tampil di halaman utama</p>
          </div>
        </div>
        <ReviewList initialItems={reviews || []} deleteReview={deleteReview} toggleVisibility={toggleVisibility} />
      </div>
    </>
  );
}
