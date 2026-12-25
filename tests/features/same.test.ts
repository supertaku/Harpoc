import { describe, expect, it } from '@jest/globals';
import { checkUp } from '../../src/features/demo/checkup';
import { likeness, Lookup, twins, type Known } from '../../src/features/demo/same';
import samples from '../same-login/samples.json';

type Side = [string, string, string[], string[]];
const known = ([name, identity, sites, packages]: Side): Known => ({ name, identity, sites, packages });

describe('is this the same login?', () => {
  it.each(samples.map((sample) => [sample.why, sample] as const))('%s', (_why, sample) => {
    const a = known(sample.a as Side), b = known(sample.b as Side);
    expect(likeness(a, b) ?? null).toBe(sample.is);
    expect(likeness(b, a) ?? null).toBe(sample.is);
    expect(new Lookup([b]).find(a).map(({ like }) => like)).toEqual(sample.is ? [sample.is] : []);
  });
  it('never puts two websites in one group because a third login has none', () => {
    const [school, plain, library] = [known(['Portal', 'sam', ['school.edu'], []]), known(['Portal', 'sam', [], []]), known(['Portal', 'sam', ['library.org'], []])];
    expect(twins([school, plain, library])).toEqual([[school, plain]]);
  });
  it('doesn’t call a login saved twice a password used twice', () => {
    const login = (id: number, name: string, password: string) => ({ id, name, identity: 'ana', password });
    const strong = 'kT9#mv2!qLx';
    expect(checkUp([login(1, 'Netflix', strong), login(2, 'netflix', strong)])).toMatchObject({ twins: [[1, 2]], reused: [] });
    expect(checkUp([login(1, 'Netflix', strong), login(2, 'netflix', strong), login(3, 'Mail', strong)])).toMatchObject({ twins: [[1, 2]], reused: [[1, 3]] });
  });
  it('stays quick with thousands of logins', () => {
    const many = Array.from({ length: 4000 }, (_, i) => known([`Shop ${i}`, 'ana', [`shop${i}.com`], []]));
    const start = Date.now();
    expect(twins(many)).toEqual([]);
    expect(Date.now() - start).toBeLessThan(1500);
  });
});
