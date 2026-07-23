import User from '@/lib/models/User';
import Role from '@/lib/models/Role';
import { ROLES } from '@/lib/constants/roles';
import { hashPassword } from '@/lib/auth/password';

function formatUser(user) {
  const obj = user.toJSON ? user.toJSON() : user;
  return {
    ...obj,
    role: user.role
      ? {
          id: user.role._id?.toString() || user.role.id,
          name: user.role.name,
          description: user.role.description,
        }
      : null,
  };
}

export async function listRoles() {
  const roles = await Role.find().sort({ name: 1 }).select('name description');
  return roles.map((role) => ({
    id: role._id.toString(),
    name: role.name,
    description: role.description,
  }));
}

export async function listAssigneeCandidates({ page = 1, limit = 100 }) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safePage = Math.max(page, 1);
  const skip = (safePage - 1) * safeLimit;

  const [users, total] = await Promise.all([
    User.find().select('name').sort({ name: 1 }).skip(skip).limit(safeLimit),
    User.countDocuments(),
  ]);

  return {
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

export async function listUsers({ page = 1, limit = 20 }) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safePage = Math.max(page, 1);
  const skip = (safePage - 1) * safeLimit;

  const [users, total] = await Promise.all([
    User.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('role', 'name description'),
    User.countDocuments(),
  ]);

  return {
    users: users.map(formatUser),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

export async function createUser({ name, email, password, roleId, isVerified = true }) {
  if (!name?.trim() || !email?.trim() || !password) {
    throw new Error('Name, email, and password are required');
  }

  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters');
  }

  const role = await Role.findById(roleId);
  if (!role) {
    throw new Error('Role not found');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error('Email already exists');
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: role._id,
    isVerified,
  });

  await user.populate('role', 'name description');
  return formatUser(user);
}

export async function updateUserRole(userId, roleId, authUser) {
  const role = await Role.findById(roleId);
  if (!role) {
    throw new Error('Role not found');
  }

  const user = await User.findById(userId);
  if (!user) {
    return null;
  }

  if (user._id.toString() === authUser._id.toString()) {
    const currentRole = await Role.findById(user.role);
    if (currentRole?.name === ROLES.ADMIN && role.name !== ROLES.ADMIN) {
      const adminRole = await Role.findByName(ROLES.ADMIN);
      const adminCount = await User.countDocuments({ role: adminRole._id });
      if (adminCount <= 1) {
        throw new Error('Cannot remove the last admin user');
      }
    }
  }

  user.role = role._id;
  await user.save();
  await user.populate('role', 'name description');
  return formatUser(user);
}

export async function deleteUser(userId, authUser) {
  const user = await User.findById(userId);
  if (!user) {
    return false;
  }

  if (user._id.toString() === authUser._id.toString()) {
    throw new Error('Cannot delete your own account');
  }

  const role = await Role.findById(user.role);
  if (role?.name === ROLES.ADMIN) {
    const adminRole = await Role.findByName(ROLES.ADMIN);
    const adminCount = await User.countDocuments({ role: adminRole._id });
    if (adminCount <= 1) {
      throw new Error('Cannot delete the last admin user');
    }
  }

  await user.deleteOne();
  return true;
}
