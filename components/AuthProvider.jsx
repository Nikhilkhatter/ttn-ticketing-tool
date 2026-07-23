'use client';

import { AuthProvider } from '@/contexts/AuthContext';

export default function AppAuthProvider({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
