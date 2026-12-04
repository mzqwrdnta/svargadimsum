import type { ReactNode } from 'react';
import '@/components/OutletCard.css';
import './outlet.css';

export default function OutletLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
