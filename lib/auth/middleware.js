import { verifyAccessToken } from './tokens.js';
import { AuthError } from './errors.js';

export { AuthError } from './errors.js';

export function requireAuth(request) {
  const header = request.headers.get('authorization');

  if (!header?.startsWith('Bearer ')) {
    throw new AuthError('Unauthorized');
  }

  try {
    return verifyAccessToken(header.slice(7));
  } catch {
    throw new AuthError('Invalid token');
  }
}
