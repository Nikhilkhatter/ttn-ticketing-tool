import { hasPermission } from './permissionHelpers';
import { resolveAuthUser } from './resolveAuthUser';
import { ForbiddenError } from './errors';
import { handleAuthError } from './handleAuthError';

export function withPermission(handler, requiredPermission) {
  return async (request, context) => {
    try {
      const authUser = await resolveAuthUser(request);

      if (!hasPermission(authUser, requiredPermission)) {
        throw new ForbiddenError();
      }

      return handler(request, context, authUser);
    } catch (error) {
      return handleAuthError(error);
    }
  };
}

export function withAuthUser(handler) {
  return async (request, context) => {
    try {
      const authUser = await resolveAuthUser(request);
      return handler(request, context, authUser);
    } catch (error) {
      return handleAuthError(error);
    }
  };
}
