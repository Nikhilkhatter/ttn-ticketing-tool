import {
  addRefreshTokenToUser,
  findMatchingRefreshToken,
  removeRefreshTokenEntry,
} from './refreshToken.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from './tokens.js';

export async function issueAuthSession(user) {
  const accessToken = generateAccessToken(user);
  const plainRefresh = generateRefreshToken(user);
  const payload = verifyRefreshToken(plainRefresh);
  const expiresAt = new Date(payload.exp * 1000);

  await addRefreshTokenToUser(user, plainRefresh, expiresAt);

  return {
    accessToken,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
    plainRefresh,
  };
}

export async function rotateRefreshSession(user) {
  const accessToken = generateAccessToken(user);
  const plainRefresh = generateRefreshToken(user);
  const payload = verifyRefreshToken(plainRefresh);
  const expiresAt = new Date(payload.exp * 1000);

  await addRefreshTokenToUser(user, plainRefresh, expiresAt);

  return { accessToken, plainRefresh };
}

export {
  findMatchingRefreshToken,
  removeRefreshTokenEntry,
};
