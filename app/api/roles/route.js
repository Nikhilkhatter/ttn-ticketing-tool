import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { listRoles } from '@/lib/services/userService';

export const GET = withPermission(async () => {
  await connectDB();

  const roles = await listRoles();
  return NextResponse.json({ roles }, { status: 200 });
}, PERMISSIONS.USER_MANAGE);
