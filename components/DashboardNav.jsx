'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { PERMISSIONS } from '@/lib/constants/permissions';
import PermissionGate from '@/components/PermissionGate';

export default function DashboardNav() {
  const { user, role, logout } = useAuth();

  async function handleLogout() {
    await logout();
    window.location.href = '/login';
  }

  return (
    <header className="dashboard-nav">
      <div className="dashboard-nav__brand">
        <Link href="/dashboard/tickets">Support Tickets</Link>
        <PermissionGate permission={PERMISSIONS.USER_MANAGE}>
          <Link href="/dashboard/users" className="dashboard-nav__link">
            Users
          </Link>
        </PermissionGate>
      </div>
      <div className="dashboard-nav__actions">
        <span className="dashboard-nav__user">
          {user?.name}
          {role?.name ? ` (${role.name})` : ''}
        </span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}
