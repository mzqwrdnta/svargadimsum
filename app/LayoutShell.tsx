'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Preloader from '@/components/Preloader';
import Header from '@/components/Header';
import { CheckoutRequest, subscribeToCheckoutRequest } from '@/lib/cart';

const CartSidebar = dynamic(() => import('@/components/CartSidebar'), { ssr: false });
const OrderCheckoutModal = dynamic(() => import('@/components/OrderCheckoutModal'), { ssr: false });

export default function LayoutShell({
  children,
  showFrozenNav = true,
  frozenLabel = 'Frozen',
}: {
  children: React.ReactNode;
  showFrozenNav?: boolean;
  frozenLabel?: string;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const isLinkHub = pathname === '/link' || pathname.startsWith('/link/');
  const [checkoutReq, setCheckoutReq] = useState<CheckoutRequest | undefined>(undefined);

  useEffect(() => {
    if (isAdmin) return;
    return subscribeToCheckoutRequest((detail) => {
      setCheckoutReq(detail ?? {});
    });
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      {!isLinkHub && <Preloader />}
      {!isLinkHub && <Header showFrozenNav={showFrozenNav} frozenLabel={frozenLabel} />}
      <main>{children}</main>
      <CartSidebar />
      {checkoutReq !== undefined && <OrderCheckoutModal initialRequest={checkoutReq} />}
    </>
  );
}
