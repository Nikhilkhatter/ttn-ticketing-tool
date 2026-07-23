import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { updateUserRole, deleteUser } from '@/lib/services/userService';

export const PATCH = withPermission(async (request, context, authUser) => {
  await connectDB();

  const { id } = await context.params;
  const body = await request.json();

  if (!body.roleId) {
    return NextResponse.json({ error: 'roleId is required' }, { status: 400 });
  }

  try {
    const user = await updateUserRole(id, body.roleId, authUser);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    return NextResponse.json(user, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update user';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}, PERMISSIONS.USER_MANAGE);

export const DELETE = withPermission(async (_request, context, authUser) => {
  await connectDB();

  const { id } = await context.params;

  try {
    const deleted = await deleteUser(id, authUser);
    if (!deleted) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete user';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}, PERMISSIONS.USER_MANAGE);
