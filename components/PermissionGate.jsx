'use client';

import { useAuth } from '@/hooks/useAuth';

export default function PermissionGate({ permission, permissions, requireAll = false, children, fallback = null }) {
  const { can, canAny, canAll } = useAuth();

  let allowed = false;

  if (permission) {
    allowed = can(permission);
  } else if (Array.isArray(permissions) && permissions.length > 0) {
    allowed = requireAll ? canAll(permissions) : canAny(permissions);
  }

  if (!allowed) {
    return fallback;
  }

  return children;
}
