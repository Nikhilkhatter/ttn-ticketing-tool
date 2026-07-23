export function can(permissions, permission) {
  return Array.isArray(permissions) && permissions.includes(permission);
}

export function canAny(permissions, requiredPermissions) {
  return requiredPermissions.some((permission) => can(permissions, permission));
}

export function canAll(permissions, requiredPermissions) {
  return requiredPermissions.every((permission) => can(permissions, permission));
}
