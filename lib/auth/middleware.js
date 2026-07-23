import { verifyAccessToken } from './tokens.js';

export class AuthError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'AuthError';
    this.status = 401;
  }
}

export function requireAuth(request) {
  const header = request.headers.get('authorization');

  if (!header?.startsWith('Bearer ')) {
    throw new AuthError();
  }

  try {
    return verifyAccessToken(header.slice(7));
  } catch {
    throw new AuthError();
  }
}
