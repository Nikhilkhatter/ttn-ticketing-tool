import crypto from 'crypto';
import jwt from 'jsonwebtoken';

function getAccessSecret() {
  const secret = process.env.ACCESS_TOKEN_SECRET;
  if (!secret) {
    throw new Error('ACCESS_TOKEN_SECRET is not defined in environment variables');
  }
  return secret;
}

function getRefreshSecret() {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  if (!secret) {
    throw new Error('REFRESH_TOKEN_SECRET is not defined in environment variables');
  }
  return secret;
}

export function generateAccessToken(user) {
  const roleId = user.role?._id?.toString() || user.role?.toString();

  return jwt.sign(
    {
      userId: user._id.toString(),
      roleId,
      type: 'access',
    },
    getAccessSecret(),
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' }
  );
}

export function generateRefreshToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      type: 'refresh',
      jti: crypto.randomUUID(),
    },
    getRefreshSecret(),
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '30d' }
  );
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, getAccessSecret());
  if (payload.type !== 'access') {
    throw new Error('Invalid access token type');
  }
  return payload;
}

export function verifyRefreshToken(token) {
  const payload = jwt.verify(token, getRefreshSecret());
  if (payload.type !== 'refresh') {
    throw new Error('Invalid refresh token type');
  }
  return payload;
}
