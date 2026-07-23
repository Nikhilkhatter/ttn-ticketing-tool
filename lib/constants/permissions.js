export const PERMISSIONS = {
  TICKET_CREATE: 'ticket.create',
  TICKET_VIEW: 'ticket.view',
  TICKET_UPDATE_OWN: 'ticket.update.own',
  TICKET_UPDATE_ANY: 'ticket.update.any',
  TICKET_DELETE: 'ticket.delete',
  USER_MANAGE: 'user.manage',
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const PERMISSION_DEFINITIONS = [
  {
    name: PERMISSIONS.TICKET_CREATE,
    description: 'Create new support tickets',
  },
  {
    name: PERMISSIONS.TICKET_VIEW,
    description: 'View ticket details and lists',
  },
  {
    name: PERMISSIONS.TICKET_UPDATE_OWN,
    description: 'Update tickets created by the current user',
  },
  {
    name: PERMISSIONS.TICKET_UPDATE_ANY,
    description: 'Update any ticket regardless of ownership',
  },
  {
    name: PERMISSIONS.TICKET_DELETE,
    description: 'Delete tickets',
  },
  {
    name: PERMISSIONS.USER_MANAGE,
    description: 'Create, update, delete users and assign roles',
  },
];
