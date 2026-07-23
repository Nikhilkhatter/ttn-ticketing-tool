'use client';

import RequireAuth from '@/components/RequireAuth';
import DashboardNav from '@/components/DashboardNav';

export default function DashboardLayout({ children }) {
  return (
    <RequireAuth>
      <div className="dashboard">
        <DashboardNav />
        <main className="dashboard-main">{children}</main>
      </div>
    </RequireAuth>
  );
}
