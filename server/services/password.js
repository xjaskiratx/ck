import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// Staff/admin passwords are stored only as scrypt hashes: "scrypt$N$r$p$salt$hash" (base64 parts).
const scryptAsync = promisify(scrypt);
const COST = { N: 16384, r: 8, p: 1 };
const KEY_LENGTH = 64;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

const derive = (password, salt, length, { N, r, p }) =>
  scryptAsync(String(password).normalize('NFKC'), salt, length, { N, r, p, maxmem: 64 * 1024 * 1024 });

export function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Password must be at most ${PASSWORD_MAX} characters.`;
  return '';
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, KEY_LENGTH, COST);
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

// Always does the same scrypt work, even for unknown users, so response time does not reveal
// which usernames exist.
export async function verifyPassword(password, stored) {
  const parts = typeof stored === 'string' ? stored.split('$') : [];
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    await derive(password, randomBytes(16), KEY_LENGTH, COST);
    return false;
  }
  const [, N, r, p, salt, expected] = parts;
  const want = Buffer.from(expected, 'base64');
  const got = await derive(password, Buffer.from(salt, 'base64'), want.length, { N: Number(N), r: Number(r), p: Number(p) });
  return got.length === want.length && timingSafeEqual(got, want);
}

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/;
export const normalizeUsername = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');
// Accounts made only for password login keep a placeholder in the (required, unique) phone field.
export const loginOnlyPhone = (username) => `login:${username}`;
export const isLoginOnlyPhone = (phone) => typeof phone === 'string' && phone.startsWith('login:');
