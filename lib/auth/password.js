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

export async function hashPassword(plain) {
  return bcrypt.hash(plain + getSecretKey(), getBcryptRounds());
}

export async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain + getSecretKey(), hash);
}
