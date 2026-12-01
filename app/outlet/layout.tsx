import type { ReactNode } from 'react';
import './outlet.css';

export default function OutletLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
