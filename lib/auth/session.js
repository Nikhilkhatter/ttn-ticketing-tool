import {
  addRefreshTokenToUser,
  findMatchingRefreshToken,
  removeRefreshTokenEntry,
} from './refreshToken.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from './tokens.js';
import { formatAuthUser } from './resolveAuthUser.js';

export async function issueAuthSession(user, populatedUser = null) {
  const tokenSource = populatedUser || user;
  const accessToken = generateAccessToken(tokenSource);
  const plainRefresh = generateRefreshToken(user);
  const payload = verifyRefreshToken(plainRefresh);
  const expiresAt = new Date(payload.exp * 1000);

  await addRefreshTokenToUser(user, plainRefresh, expiresAt);

  return {
    accessToken,
    user: formatAuthUser(populatedUser || user),
    plainRefresh,
  };
}

export async function rotateRefreshSession(user, populatedUser = null) {
  const tokenSource = populatedUser || user;
  const accessToken = generateAccessToken(tokenSource);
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
