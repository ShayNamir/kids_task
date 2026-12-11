import * as Crypto from 'expo-crypto';

/**
 * Hashes a 4-digit PIN with the parent auth user id.
 * Matches the Stage 2 DB contract: SHA-256 of `pin || ':' || auth.uid()`.
 */
export async function hashPin(pin: string, userId: string): Promise<string> {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits');
  }
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${pin}:${userId}`,
  );
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
