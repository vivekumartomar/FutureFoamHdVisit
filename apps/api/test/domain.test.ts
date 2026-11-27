import { describe, expect, it, vi, afterEach } from 'vitest';
import { canAccessStore } from '../src/authorization/policy.js';
import {
  decimal,
  storeInput,
  userInput,
  visitInput,
  today,
} from '../src/application/validation.js';
import { hashPassword, verifyPassword } from '../src/auth/password.js';
const actor = { id: 'rep-one', userLevel: 'SR' as const };
afterEach(() => vi.useRealTimers());
describe('FRS role visibility', () => {
  it('shows unassigned stores to all roles', () => {
    for (const userLevel of ['A', 'SM', 'SR'] as const)
      expect(
        canAccessStore({ id: 'one', userLevel }, { createdById: 'other', representativeIds: [] }),
      ).toBe(true);
  });
  it('does not give a representative creator an undocumented access exception', () => {
    expect(canAccessStore(actor, { createdById: actor.id, representativeIds: ['other'] })).toBe(
      false,
    );
  });
  it('applies direct assignments and reporting relationships without treating other reps as reports', () => {
    const store = { createdById: 'other', representativeIds: ['rep-one', 'rep-two'] };
    expect(canAccessStore(actor, store)).toBe(true);
    expect(canAccessStore({ id: 'manager', userLevel: 'SM' }, store, ['rep-two'])).toBe(true);
    expect(canAccessStore({ id: 'manager', userLevel: 'SM' }, store, ['unrelated'])).toBe(false);
  });
  it('keeps manager-created stores visible even if assigned elsewhere', () => {
    expect(
      canAccessStore(
        { id: 'manager', userLevel: 'SM' },
        { createdById: 'manager', representativeIds: ['other'] },
      ),
    ).toBe(true);
  });
});
describe('source field validation', () => {
  it('preserves leading zeros and 20-digit store identifiers without numeric coercion', () => {
    expect(
      storeInput({ storeNumber: '00012345678901234567', address: 'A', city: 'B', stateCode: 'IL' })
        .storeNumber,
    ).toBe('00012345678901234567');
  });
  it.each(['1a', '1.5', '-1', '123456789012345678901'])(
    'rejects invalid Store Number %s',
    (storeNumber) => {
      expect(() => storeInput({ storeNumber, address: 'A', city: 'B', stateCode: 'IL' })).toThrow();
    },
  );
  it('checks valid ISO country codes, uppercase codes and case-insensitive user identity', () => {
    const value = userInput({ userId: 'MyID', userLevel: 'SM', country: 'IN' });
    expect(value.userIdNormalized).toBe('myid');
    for (const country of ['in', 'ZZ', 'XX', '123'])
      expect(() => userInput({ userId: 'a', userLevel: 'A', country })).toThrow();
  });
  it('preserves exact decimals and rejects excess precision rather than rounding', () => {
    expect(decimal('99999999.99', 'price')).toBe('99999999.99');
    expect(decimal('-12.3', 'price')).toBe('-12.30');
    for (const value of ['1.001', '100000000', 'NaN', '1e3'])
      expect(() => decimal(value, 'price')).toThrow();
    expect(decimal('', 'price')).toBe('0.00');
    expect(decimal(null, 'price')).toBe('0.00');
  });
  it('uses Asia/Kolkata across the UTC day boundary', () => {
    expect(today('Asia/Kolkata', new Date('2026-11-27T18:31:00Z'))).toBe('2026-11-28');
  });
  it('defaults all six stock and three installed values, and disallows impossible/future dates', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-27T10:00:00Z'));
    const value = visitInput({ visitDate: '2026-11-27' }, 'Asia/Kolkata', 'A');
    expect(value.stockItems).toHaveLength(6);
    expect(value.stockItems.every((s) => s.price === '0.00' && !s.inStock)).toBe(true);
    expect([value.lifeProof, value.tempur, value.stepAhead]).toEqual(['0.00', '0.00', '0.00']);
    for (const date of ['2026-11-28', '2026-02-30'])
      expect(() => visitInput({ visitDate: date }, 'Asia/Kolkata', 'A')).toThrow();
  });
  it('rejects unknown fields, stock products and duplicate stock entries', () => {
    expect(() =>
      storeInput({
        storeNumber: '1',
        address: 'A',
        city: 'B',
        stateCode: 'IL',
        createdById: 'spoof',
      }),
    ).toThrow();
    const item = { productCode: 'CONTRACTOR', price: '0', inStock: false };
    expect(() =>
      visitInput({ visitDate: '2020-01-01', stockItems: [item, item] }, 'Asia/Kolkata', 'A'),
    ).toThrow();
  });
});
describe('local credentials', () => {
  it('uses salted hashes, verifies the correct secret and rejects incorrect or malformed credentials', async () => {
    const one = await hashPassword('a test-only secret');
    const two = await hashPassword('a test-only secret');
    expect(one).not.toEqual(two);
    expect(one).not.toContain('a test-only secret');
    expect(await verifyPassword('a test-only secret', one)).toBe(true);
    expect(await verifyPassword('wrong secret', one)).toBe(false);
    expect(await verifyPassword('anything', 'scrypt$999999999999$8$1$bad$bad')).toBe(false);
  }, 10000);
});
