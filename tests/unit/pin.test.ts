import { createHash } from 'node:crypto';

import { hashPin, isValidPin } from '../../utils/pin';

describe('PIN hashing and validation', () => {
  it('accepts exactly 4 digits', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('0000')).toBe(true);
    expect(isValidPin('12')).toBe(false);
    expect(isValidPin('12345')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
    expect(isValidPin('')).toBe(false);
  });

  it('hashes as hex(SHA-256(pin + ":" + userId))', async () => {
    const pin = '2468';
    const userId = 'user_abc123';
    const expected = createHash('sha256').update(`${pin}:${userId}`).digest('hex');
    await expect(hashPin(pin, userId)).resolves.toBe(expected);
  });

  it('produces different hashes for different users with the same PIN', async () => {
    const a = await hashPin('1111', 'user-a');
    const b = await hashPin('1111', 'user-b');
    expect(a).not.toBe(b);
  });

  it('rejects non-4-digit PIN before hashing', async () => {
    await expect(hashPin('999', 'user-x')).rejects.toThrow(/4 digits/i);
  });
});
