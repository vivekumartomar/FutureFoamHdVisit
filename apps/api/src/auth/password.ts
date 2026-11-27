import { randomBytes } from 'node:crypto';
import { argon2id, hash, verify } from 'argon2';
/** Master requirements §8: Argon2id for local credentials. Salt and cost are encoded in the hash. */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    type: argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    hashLength: 32,
    salt: randomBytes(16),
  });
}
export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  // Only this application's bounded-cost format is accepted, preventing oversized-cost hashes.
  if (!/^\$argon2id\$v=19\$m=65536,t=3,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/.test(encoded))
    return false;
  try {
    return await verify(encoded, password);
  } catch {
    return false;
  }
}
