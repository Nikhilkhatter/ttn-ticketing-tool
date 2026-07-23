import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import { withPermission } from '@/lib/auth/withPermission';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { listAssigneeCandidates } from '@/lib/services/userService';

export const GET = withPermission(async (request) => {
  await connectDB();

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get('page') || 1);
  const limit = Number(searchParams.get('limit') || 100);

  const result = await listAssigneeCandidates({ page, limit });
  return NextResponse.json(result, { status: 200 });
}, PERMISSIONS.TICKET_VIEW);
