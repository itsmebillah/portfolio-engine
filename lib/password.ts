import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

// Stored format: scrypt$<salt hex>$<hash hex>
// Uses Node's built-in crypto.scrypt, so no new dependency is
// needed. Cost parameters (N=16384, r=8, p=1) match the OWASP
// recommendation for scrypt password hashing.
const HASH_PREFIX = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 64;

// Anything stored in this format is a hash; anything else in
// the password column is a legacy plaintext password.
export function isPasswordHash(
  value: string | null | undefined
): boolean {

  return !!value && value.startsWith(HASH_PREFIX + "$");
}

export async function hashPassword(
  plainPassword: string
): Promise<string> {

  const salt = randomBytes(SALT_BYTES);
  const hash = await scrypt(
    plainPassword,
    salt,
    KEY_BYTES
  ) as Buffer;

  return [
    HASH_PREFIX,
    salt.toString("hex"),
    hash.toString("hex"),
  ].join("$");
}

// Verifies a password against the stored value. Accepts scrypt
// hashes and, for rows created before hashing, the old plaintext
// value — those rows are upgraded to a hash on the next login.
export async function verifyPassword(
  plainPassword: string,
  storedPassword: string | null | undefined
): Promise<boolean> {

  if (!plainPassword || !storedPassword) {
    return false;
  }

  if (!isPasswordHash(storedPassword)) {
    return plainPassword === storedPassword;
  }

  const parts = storedPassword.split("$");

  if (parts.length !== 3) {
    return false;
  }

  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  const actual = await scrypt(
    plainPassword,
    salt,
    KEY_BYTES
  ) as Buffer;

  if (actual.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(actual, expected);
}
