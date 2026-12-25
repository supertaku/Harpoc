import { describe, expect, it } from '@jest/globals';
import { checkUp, easyToGuess, opinionOf } from '../../src/features/demo/checkup';

const login = (id: number, password: string, name = 'Shop', changedAt?: number) => ({ id, name, identity: 'ana@example.com', password, changedAt });

describe('password check-up', () => {
  it.each(['12345678', 'password1', 'P@ssw0rd!', 'qwertyuiop', 'aaaaaaaaaa', 'short', '1990120515', 'shop2024!', 'iloveyou143'])(
    'finds %s easy to guess', (password) => expect(easyToGuess(login(1, password))).toBe(true));
  it.each(['kT9#mv2!qLx', 'purple-otter-dances-softly', 'Zebra7Lantern2Cloud'])(
    'is happy with %s', (password) => expect(easyToGuess(login(1, password))).toBe(false));
  it('groups passwords used twice and spots old ones', () => {
    const now = 1_800_000_000_000;
    const found = checkUp([login(1, 'kT9#mv2!qLx', 'Mail'), login(2, 'kT9#mv2!qLx', 'Bank'), login(3, 'purple-otter-dances', 'Shop', now - 3 * 365 * 86_400_000),
      login(4, 'Zebra7Lantern2Cloud', 'Cinema', now - 1000)], now);
    expect(found).toEqual({ twins: [], reused: [[1, 2]], weak: [], old: [3], checked: 4 });
  });
});

describe('what Pip thinks of a typed password', () => {
  const ask = (password: string, shared = false) => opinionOf({ shares: () => shared }, { password, name: 'Shop', identity: 'ana' });
  it('waits, falls over, notices the same outfit, or bounces', () => {
    expect([ask('abc'), ask('shop2024!'), ask('kT9#mv2!qLx', true), ask('kT9#mv2!qLx')]).toEqual([undefined, 'weak', 'shared', 'strong']);
  });
});
