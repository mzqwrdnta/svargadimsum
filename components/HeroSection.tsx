import HeroSectionClient from './HeroSectionClient';
import { getPublicHeroSlides } from '@/lib/data/public';

export default async function HeroSection() {
  const activeSlides = await getPublicHeroSlides();
  return <HeroSectionClient slides={activeSlides} />;
}
