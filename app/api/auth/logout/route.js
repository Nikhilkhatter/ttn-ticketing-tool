import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/connect';
import User from '@/lib/models/User';
import { clearRefreshCookie, refreshCookieName } from '@/lib/auth/cookies';
import { findMatchingRefreshToken, removeRefreshTokenEntry } from '@/lib/auth/session';
import { verifyRefreshToken } from '@/lib/auth/tokens';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const plainRefresh = cookieStore.get(refreshCookieName)?.value;

    if (plainRefresh) {
      try {
        const payload = verifyRefreshToken(plainRefresh);
        await connectDB();
        const user = await User.findById(payload.userId).select('+refreshTokens');
        if (user) {
          const entry = await findMatchingRefreshToken(user, plainRefresh);
          if (entry) {
            await removeRefreshTokenEntry(user, entry.tokenHash);
          }
        }
      } catch {
        // Invalid token — still clear cookie below
      }
    }

    const response = NextResponse.json({ message: 'Logged out' }, { status: 200 });
    clearRefreshCookie(response);
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
