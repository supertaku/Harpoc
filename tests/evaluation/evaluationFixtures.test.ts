import { describe, expect, it } from '@jest/globals';
import { createEvaluationRandom, createEvaluationResidents } from '../../src/features/evaluation/evaluationFixtures';

const spawn = { x: 128, y: 352 } as const;

describe('evaluationFixtures', () => {
  it.each([
    ['empty', 0],
    ['small', 10],
    ['normal', 36],
    ['dense', 120],
  ] as const)('creates the expected %s resident count', (fixture, count) => {
    expect(createEvaluationResidents(fixture, spawn)).toHaveLength(count);
  });

  it('repeats display identities, families, appearances and seed positions exactly', () => {
    const first = createEvaluationResidents('normal', spawn);
    const second = createEvaluationResidents('normal', spawn);

    expect(first).toEqual(second);
    expect(new Set(first.map(({ id }) => id)).size).toBe(first.length);
    expect(first.every(({ position }) => position.x === spawn.x && position.y === spawn.y)).toBe(true);
    expect(new Set(first.map(({ appearanceId }) => appearanceId)).size).toBe(16);
    expect(first.some(({ serviceName }) => serviceName === 'Example Mail')).toBe(true);
    expect(first.filter(({ serviceName }) => serviceName === 'Example Mail').length).toBeGreaterThan(1);
    expect(first.some(({ familyId }) => familyId !== undefined)).toBe(true);
    expect(Object.keys(first[0] ?? {})).not.toContain('credential');
  });

  it.each(['normal', 'dense'] as const)('gives repeated %s service accounts distinct labels', (fixture) => {
    const residents = createEvaluationResidents(fixture, spawn);
    const identities = residents.map(({ serviceName, accountLabel }) => `${serviceName}\u0000${accountLabel}`);

    expect(new Set(identities).size).toBe(residents.length);
  });

  it('creates repeatable independent appearance random streams', () => {
    const first = createEvaluationRandom('evaluation-appearance-01');
    const repeated = createEvaluationRandom('evaluation-appearance-01');
    const other = createEvaluationRandom('evaluation-appearance-02');

    expect([first(), first()]).toEqual([repeated(), repeated()]);
    expect(other()).not.toBe(createEvaluationRandom('evaluation-appearance-01')());
  });
});
