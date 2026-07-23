'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function Home() {
  const { loading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(isAuthenticated ? '/dashboard/tickets' : '/login');
    }
  }, [loading, isAuthenticated, router]);

  return (
    <div className="page-center">
      <p className="muted">Redirecting…</p>
    </div>
  );
}
