import { ROLES } from './roles.js';

/**
 * Maps legacy CSV role strings to RBAC role names.
 * Change MANAGER mapping here before running db:seed if needed.
 */
export const LEGACY_ROLE_MAP = {
  AGENT: ROLES.AGENT,
  MANAGER: ROLES.AGENT,
  ADMIN: ROLES.ADMIN,
  USER: ROLES.USER,
};

export function resolveLegacyRoleName(csvRole) {
  const normalized = (csvRole || 'AGENT').trim().toUpperCase();
  return LEGACY_ROLE_MAP[normalized] || ROLES.USER;
}
