'use client';

import { useEffect, useState } from 'react';
import { ROLES } from '@/lib/constants/roles';

function RoleBadge({ name }) {
  const className = name ? `badge badge-role badge-role-${name.toLowerCase()}` : 'badge';
  return <span className={className}>{name || '—'}</span>;
}

export default function UserRoleRow({ user, roles, onSave, saving }) {
  const savedRoleId = user.role?.id || '';
  const [draftRoleId, setDraftRoleId] = useState(savedRoleId);
  const [rowError, setRowError] = useState('');

  useEffect(() => {
    setDraftRoleId(savedRoleId);
    setRowError('');
  }, [user.id, savedRoleId]);

  const hasChanges = draftRoleId !== savedRoleId;
  const isAdminUser = user.role?.name === ROLES.ADMIN;
  const assignableRoles = roles.filter((role) => role.name !== ROLES.ADMIN);

  async function handleSave() {
    setRowError('');
    try {
      await onSave(user.id, draftRoleId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update role';
      setRowError(message);
    }
  }

  function handleCancel() {
    setDraftRoleId(savedRoleId);
    setRowError('');
  }

  return (
    <tr>
      <td>{user.name}</td>
      <td>{user.email}</td>
      <td>
        <RoleBadge name={user.role?.name} />
      </td>
      <td>
        {isAdminUser ? (
          <span className="muted">—</span>
        ) : (
        <div className="user-role-edit">
          <select
            className="input"
            value={draftRoleId}
            onChange={(event) => setDraftRoleId(event.target.value)}
            disabled={saving}
            aria-label={`Role for ${user.name}`}
          >
            {assignableRoles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
          {hasChanges ? (
            <div className="user-role-edit__actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          ) : null}
          {rowError ? <p className="field-error">{rowError}</p> : null}
        </div>
        )}
      </td>
    </tr>
  );
}
