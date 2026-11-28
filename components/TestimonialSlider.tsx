import TestimonialSliderClient from './TestimonialSliderClient';
import { getPublicTestimonials } from '@/lib/data/public';

export default async function TestimonialSlider() {
  const activeTestimonials = await getPublicTestimonials();
  return <TestimonialSliderClient testimonials={activeTestimonials} />;
}
