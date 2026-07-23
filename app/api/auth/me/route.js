import { NextResponse } from 'next/server';
import { withAuthUser } from '@/lib/auth/withPermission';

export const GET = withAuthUser(async (_request, _context, authUser) => {
  return NextResponse.json(
    {
      user: {
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        isVerified: authUser.isVerified,
        role: authUser.role,
      },
      role: authUser.role,
      permissions: authUser.permissions,
    },
    { status: 200 }
  );
});
