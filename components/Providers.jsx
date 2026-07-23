'use client';

import AppAuthProvider from '@/components/AuthProvider';
import { ToastProvider } from '@/contexts/ToastContext';

export default function Providers({ children }) {
  return (
    <AppAuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AppAuthProvider>
  );
}
