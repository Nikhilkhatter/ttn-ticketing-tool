import { ROLES } from '@/lib/constants/roles';
import { PERMISSIONS } from '@/lib/constants/permissions';

export function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

export function hasAnyPermission(user, permissions) {
  return permissions.some((permission) => hasPermission(user, permission));
}

export function hasAllPermissions(user, permissions) {
  return permissions.every((permission) => hasPermission(user, permission));
}

export function isAdmin(user) {
  return user?.role?.name === ROLES.ADMIN;
}

export function canUpdateTicket(user, ticket) {
  if (hasPermission(user, PERMISSIONS.TICKET_UPDATE_ANY)) {
    return true;
  }

  if (!hasPermission(user, PERMISSIONS.TICKET_UPDATE_OWN)) {
    return false;
  }

  const createdById = ticket.createdBy?._id?.toString() || ticket.createdBy?.toString();
  const userId = user._id?.toString();

  return createdById === userId;
}

export function canDeleteComment(user, comment) {
  if (hasPermission(user, PERMISSIONS.TICKET_UPDATE_ANY)) {
    return true;
  }

  const authorId = comment.createdBy?._id?.toString() || comment.createdBy?.toString();
  const userId = user._id?.toString();

  return authorId === userId;
}
