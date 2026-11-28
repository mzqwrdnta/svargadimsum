import React from 'react';
import { createClient } from '@/utils/supabase/server';
import AdminShell from './AdminShell';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return <>{children}</>;
  }

  return (
    <AdminShell userEmail={user.email || 'Admin'}>
      {children}
    </AdminShell>
  );
}
