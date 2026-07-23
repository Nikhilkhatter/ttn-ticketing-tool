import bcrypt from 'bcryptjs';

function getBcryptRounds() {
  const rounds = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);
  return Number.isNaN(rounds) ? 12 : rounds;
}

function getSecretKey() {
  const key = process.env.ENV_SECRET_KEY;
  if (!key) {
    throw new Error('ENV_SECRET_KEY is not defined in environment variables');
  }
  return key;
}

export async function hashRefreshToken(plain) {
  return bcrypt.hash(plain + getSecretKey(), getBcryptRounds());
}

export async function verifyRefreshTokenHash(plain, hash) {
  return bcrypt.compare(plain + getSecretKey(), hash);
}

export async function addRefreshTokenToUser(user, plain, expiresAt) {
  const tokenHash = await hashRefreshToken(plain);
  if (!user.refreshTokens) {
    user.refreshTokens = [];
  }
  user.refreshTokens.push({
    tokenHash,
    createdAt: new Date(),
    expiresAt,
  });
  await user.save();
}

export async function findMatchingRefreshToken(user, plain) {
  const now = new Date();
  for (const entry of user.refreshTokens) {
    if (entry.expiresAt < now) {
      continue;
    }
    const matches = await verifyRefreshTokenHash(plain, entry.tokenHash);
    if (matches) {
      return entry;
    }
  }
  return null;
}

export async function removeRefreshTokenEntry(user, tokenHash) {
  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== tokenHash);
  await user.save();
}
