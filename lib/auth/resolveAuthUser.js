import { connectDB } from '@/lib/db/connect';
import User from '@/lib/models/User';
import { requireAuth } from './middleware';
import { AuthError } from './errors';

function extractPermissionNames(role) {
  if (!role?.permissions) {
    return [];
  }

  return role.permissions.map((permission) => permission.name);
}

export function formatAuthUser(user) {
  const permissions = extractPermissionNames(user.role);

  return {
    _id: user._id,
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    isVerified: user.isVerified,
    role: user.role
      ? {
          _id: user.role._id,
          id: user.role._id.toString(),
          name: user.role.name,
          description: user.role.description,
        }
      : null,
    permissions,
  };
}

export async function loadUserWithPermissions(userId) {
  return User.findById(userId)
    .populate({
      path: 'role',
      populate: { path: 'permissions' },
    })
    .lean();
}

export async function resolveAuthUser(request) {
  const payload = requireAuth(request);

  await connectDB();

  const user = await loadUserWithPermissions(payload.userId);
  if (!user || !user.role) {
    throw new AuthError('Invalid token');
  }

  return formatAuthUser(user);
}
