import { PERMISSIONS } from './permissions.js';

export const ROLES = {
  ADMIN: 'ADMIN',
  AGENT: 'AGENT',
  USER: 'USER',
};

export const ROLE_DEFINITIONS = [
  {
    name: ROLES.ADMIN,
    description: 'Full system access including user management',
    permissions: [
      PERMISSIONS.TICKET_CREATE,
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.TICKET_UPDATE_OWN,
      PERMISSIONS.TICKET_UPDATE_ANY,
      PERMISSIONS.TICKET_DELETE,
      PERMISSIONS.USER_MANAGE,
    ],
  },
  {
    name: ROLES.AGENT,
    description: 'Support agent with ticket handling capabilities',
    permissions: [
      PERMISSIONS.TICKET_CREATE,
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.TICKET_UPDATE_OWN,
    ],
  },
  {
    name: ROLES.USER,
    description: 'Standard user who can create and view tickets',
    permissions: [PERMISSIONS.TICKET_CREATE, PERMISSIONS.TICKET_VIEW],
  },
];
