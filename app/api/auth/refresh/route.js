import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import User from '@/lib/models/User';
import { clearRefreshCookie, refreshCookieName, setRefreshCookie } from '@/lib/auth/cookies';
import {
  findMatchingRefreshToken,
  removeRefreshTokenEntry,
  rotateRefreshSession,
} from '@/lib/auth/session';
import { verifyRefreshToken } from '@/lib/auth/tokens';
import { loadUserWithPermissions } from '@/lib/auth/resolveAuthUser';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const plainRefresh = cookieStore.get(refreshCookieName)?.value;

    if (!plainRefresh) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let payload;
    try {
      payload = verifyRefreshToken(plainRefresh);
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const user = await User.findById(payload.userId).select('+refreshTokens');
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const entry = await findMatchingRefreshToken(user, plainRefresh);
    if (!entry) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await removeRefreshTokenEntry(user, entry.tokenHash);

    const populatedUser = await loadUserWithPermissions(user._id);
    const { accessToken, plainRefresh: newPlainRefresh } = await rotateRefreshSession(
      user,
      populatedUser
    );
    const response = NextResponse.json({ accessToken }, { status: 200 });
    setRefreshCookie(response, newPlainRefresh);
    return response;
  } catch (error) {
    console.error('Refresh error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
