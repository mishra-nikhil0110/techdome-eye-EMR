import { randomUUID } from 'node:crypto';
import { hashPassword, verifyPassword } from './password';

describe('password hashing', () => {
  const password = randomUUID();

  it('verifies the right password only', async () => {
    const stored = await hashPassword(password);
    expect(stored).not.toContain(password);
    await expect(verifyPassword(password, stored)).resolves.toBe(true);
    await expect(verifyPassword(randomUUID(), stored)).resolves.toBe(false);
  });

  it('rejects a malformed hash', async () => {
    await expect(verifyPassword(password, 'broken')).resolves.toBe(false);
  });
});
