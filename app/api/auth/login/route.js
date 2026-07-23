import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import User from '@/lib/models/User';
import { verifyPassword } from '@/lib/auth/password';
import { issueAuthSession } from '@/lib/auth/session';
import { setRefreshCookie } from '@/lib/auth/cookies';
import { loadUserWithPermissions } from '@/lib/auth/resolveAuthUser';

export async function POST(request) {
  try {
    const body = await request.json();

    if (!body.email?.trim() || !body.password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    await connectDB();

    const user = await User.findOne({ email: body.email.trim().toLowerCase() }).select(
      '+passwordHash +refreshTokens'
    );

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const populatedUser = await loadUserWithPermissions(user._id);
    const { plainRefresh, ...session } = await issueAuthSession(user, populatedUser);
    const response = NextResponse.json(session, { status: 200 });
    setRefreshCookie(response, plainRefresh);
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
