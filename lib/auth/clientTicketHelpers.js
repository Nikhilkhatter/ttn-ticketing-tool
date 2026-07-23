import { PERMISSIONS } from '@/lib/constants/permissions';

function hasPermission(permissions, permission) {
  return Array.isArray(permissions) && permissions.includes(permission);
}

export function canUpdateTicket(permissions, user, ticket) {
  if (hasPermission(permissions, PERMISSIONS.TICKET_UPDATE_ANY)) {
    return true;
  }

  if (!hasPermission(permissions, PERMISSIONS.TICKET_UPDATE_OWN)) {
    return false;
  }

  const createdById = ticket.createdBy?.id?.toString() || ticket.createdBy?.toString();
  const userId = user?.id?.toString();

  return createdById === userId;
}

export function canDeleteComment(permissions, user, comment) {
  if (hasPermission(permissions, PERMISSIONS.TICKET_UPDATE_ANY)) {
    return true;
  }

  const authorId = comment.createdBy?.id?.toString() || comment.createdBy?.toString();
  const userId = user?.id?.toString();

  return authorId === userId;
}
