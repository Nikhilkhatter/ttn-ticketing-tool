const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

export function setRefreshCookie(response, plainRefreshToken) {
  response.cookies.set(REFRESH_COOKIE_NAME, plainRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: REFRESH_MAX_AGE,
  });
}

export function clearRefreshCookie(response) {
  response.cookies.set(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 0,
  });
}

export const refreshCookieName = REFRESH_COOKIE_NAME;
