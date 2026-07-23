'use client';

import UserRoleRow from '@/components/users/UserRoleRow';

export default function UserTable({ users, roles, onSave, savingUserId }) {
  if (users.length === 0) {
    return <p className="empty-state">No users found.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="ticket-table user-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Current role</th>
            <th>Change role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <UserRoleRow
              key={user.id}
              user={user}
              roles={roles}
              onSave={onSave}
              saving={savingUserId === user.id}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
