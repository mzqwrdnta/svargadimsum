import ReviewSectionClient from './ReviewSectionClient';
import { getPublicReviews } from '@/lib/data/public';

export default async function ReviewSection() {
  const reviews = await getPublicReviews();
  return <ReviewSectionClient initialReviews={reviews} />;
}
