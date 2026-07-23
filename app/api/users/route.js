import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { listUsers, createUser } from '@/lib/services/userService';

export const GET = withPermission(async (request, _context) => {
  await connectDB();

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get('page') || 1);
  const limit = Number(searchParams.get('limit') || 20);

  const result = await listUsers({ page, limit });
  return NextResponse.json(result, { status: 200 });
}, PERMISSIONS.USER_MANAGE);

export const POST = withPermission(async (request, _context) => {
  await connectDB();

  const body = await request.json();

  try {
    const user = await createUser(body);
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create user';
    const status = message === 'Email already exists' ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}, PERMISSIONS.USER_MANAGE);
