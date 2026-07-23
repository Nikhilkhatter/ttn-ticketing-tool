'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getUsers, getRoles, patchUserRole } from '@/lib/api/client';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { useToast } from '@/hooks/useToast';
import PermissionGate from '@/components/PermissionGate';
import UserTable from '@/components/users/UserTable';
import Pagination from '@/components/tickets/Pagination';

export default function UsersPage() {
  const { apiFetch } = useAuth();
  const { showToast, dismissToast } = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingUserId, setSavingUserId] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getUsers(apiFetch, { page, limit: 20 });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page]);

  useEffect(() => {
    async function loadRoles() {
      try {
        const data = await getRoles(apiFetch);
        setRoles(data.roles || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load roles');
      }
    }

    loadRoles();
  }, [apiFetch]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleSaveRole(userId, roleId) {
    setSavingUserId(userId);
    const toastId = showToast('Updating role…', { type: 'loading', persist: true });

    try {
      const updated = await patchUserRole(apiFetch, userId, roleId);
      setUsers((prev) => prev.map((user) => (user.id === userId ? updated : user)));
      dismissToast(toastId);
      showToast('Role updated successfully.', { type: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update role';
      dismissToast(toastId);
      showToast(message, { type: 'error', duration: 6000 });
      throw err;
    } finally {
      setSavingUserId('');
    }
  }

  return (
    <PermissionGate
      permission={PERMISSIONS.USER_MANAGE}
      fallback={
        <div className="page">
          <div className="alert alert-error">You do not have permission to manage users.</div>
        </div>
      }
    >
      <div className="page">
        <div className="page-header">
          <div>
            <h1>Users</h1>
            <p className="muted">Manage user roles</p>
          </div>
        </div>

        {error ? <div className="alert alert-error">{error}</div> : null}
        {loading ? (
          <p className="muted">Loading users…</p>
        ) : (
          <UserTable
            users={users}
            roles={roles}
            onSave={handleSaveRole}
            savingUserId={savingUserId}
          />
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </PermissionGate>
  );
}
