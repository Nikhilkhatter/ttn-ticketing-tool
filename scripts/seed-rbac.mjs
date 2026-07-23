import { connectDB } from '../lib/db/connect.js';
import Permission from '../lib/models/Permission.js';
import Role from '../lib/models/Role.js';
import User from '../lib/models/User.js';
import { PERMISSION_DEFINITIONS } from '../lib/constants/permissions.js';
import { ROLE_DEFINITIONS, ROLES } from '../lib/constants/roles.js';
import { hashPassword } from '../lib/auth/password.js';
import { loadEnvFile } from './lib/load-env.mjs';

const DEFAULT_USERS = [
  {
    name: 'Admin User',
    email: 'admin@test.com',
    password: 'password123',
    roleName: ROLES.ADMIN,
  },
  {
    name: 'Agent User',
    email: 'agent@test.com',
    password: 'password123',
    roleName: ROLES.AGENT,
  },
  {
    name: 'Standard User',
    email: 'user@test.com',
    password: 'password123',
    roleName: ROLES.USER,
  },
];

async function seedPermissions() {
  const permissionMap = {};

  for (const definition of PERMISSION_DEFINITIONS) {
    const permission = await Permission.findOneAndUpdate(
      { name: definition.name },
      { $set: { description: definition.description } },
      { upsert: true, new: true }
    );
    permissionMap[definition.name] = permission._id;
  }

  return permissionMap;
}

async function seedRoles(permissionMap) {
  const roleMap = {};

  for (const definition of ROLE_DEFINITIONS) {
    const permissionIds = definition.permissions.map((name) => permissionMap[name]);

    const role = await Role.findOneAndUpdate(
      { name: definition.name },
      {
        $set: {
          description: definition.description,
          permissions: permissionIds,
        },
      },
      { upsert: true, new: true }
    );

    roleMap[definition.name] = role._id;
  }

  return roleMap;
}

async function seedDefaultUsers(roleMap) {
  for (const entry of DEFAULT_USERS) {
    const roleId = roleMap[entry.roleName];
    const email = entry.email.toLowerCase();
    const passwordHash = await hashPassword(entry.password);

    await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: entry.name,
          passwordHash,
          role: roleId,
          isVerified: true,
        },
      },
      { upsert: true, new: true }
    );
  }
}

async function seedRbac() {
  loadEnvFile();
  await connectDB();

  const permissionMap = await seedPermissions();
  console.log('Permissions seeded');

  const roleMap = await seedRoles(permissionMap);
  console.log('Roles seeded');

  await seedDefaultUsers(roleMap);
  console.log('Users seeded');
  console.log('Done');
}

seedRbac()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('RBAC seed failed:', error);
    process.exit(1);
  });
