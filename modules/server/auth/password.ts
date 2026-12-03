import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

async function deriveKey(password: string, salt: string) {
  const derived = await scryptAsync(password, salt, KEY_LENGTH);

  if (!Buffer.isBuffer(derived)) {
    throw new Error("scrypt did not return a buffer");
  }

  return derived;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = await deriveKey(password, salt);

  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");

  if (scheme !== "scrypt" || !salt || !hash) {
    return false;
  }

  const derived = await deriveKey(password, salt);
  const hashBuffer = Buffer.from(hash, "hex");

  if (hashBuffer.length !== derived.length) {
    return false;
  }

  return timingSafeEqual(hashBuffer, derived);
}
