import { readFileSync } from 'fs';
import { resolve } from 'path';
import { connectDB } from '../lib/db/connect.js';
import User from '../lib/models/User.js';
import Role from '../lib/models/Role.js';
import { hashPassword } from '../lib/auth/password.js';
import { ROLES } from '../lib/constants/roles.js';
import { loadEnvFile } from './lib/load-env.mjs';

function resolveCsvRoleName(csvRole) {
  const normalized = (csvRole || ROLES.AGENT).trim().toUpperCase();
  if (Object.values(ROLES).includes(normalized)) {
    return normalized;
  }
  return ROLES.USER;
}

function parseCsv(content) {
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    if (values.length < headers.length) continue;
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index];
    });
    rows.push(row);
  }

  return rows;
}

async function migrateLegacyStringRoles(roleByName) {
  const legacyUsers = await User.find({
    role: { $type: 'string' },
  });

  for (const user of legacyUsers) {
    const roleName = resolveCsvRoleName(user.role);
    const roleDoc = roleByName.get(roleName);
    if (roleDoc) {
      user.role = roleDoc._id;
      await user.save();
    }
  }

  if (legacyUsers.length > 0) {
    console.log(`Migrated ${legacyUsers.length} users from legacy string roles`);
  }
}

async function seedUsers() {
  loadEnvFile();

  const csvPath = resolve(process.cwd(), 'database/seed-data/users.csv');
  const csvContent = readFileSync(csvPath, 'utf8');
  const users = parseCsv(csvContent);

  if (users.length < 100) {
    throw new Error(`Expected at least 100 users in CSV, found ${users.length}`);
  }

  await connectDB();

  const roles = await Role.find();
  if (roles.length === 0) {
    throw new Error('No roles found. Run npm run db:seed:rbac first.');
  }

  const roleByName = new Map(roles.map((role) => [role.name, role]));
  await migrateLegacyStringRoles(roleByName);

  let inserted = 0;
  let skipped = 0;

  for (const row of users) {
    const email = row.email.toLowerCase();
    const existing = await User.findOne({ email });

    if (existing) {
      skipped += 1;
      continue;
    }

    const roleName = resolveCsvRoleName(row.role);
    const roleDoc = roleByName.get(roleName);
    if (!roleDoc) {
      throw new Error(`Role not found for CSV row: ${row.email} (${roleName})`);
    }

    const passwordHash = await hashPassword(row.password);
    await User.create({
      name: row.name,
      email,
      passwordHash,
      role: roleDoc._id,
      isVerified: true,
    });
    inserted += 1;
  }

  console.log(`Seed complete: ${inserted} inserted, ${skipped} skipped (${users.length} total in CSV)`);
}

seedUsers()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  });
