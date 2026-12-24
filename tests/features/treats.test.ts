import { describe, expect, it, jest } from '@jest/globals';
import { walkingMap } from '../../src/features/pocket/routes';
import { templates } from '../../src/features/pocket/model';

jest.mock('@shopify/react-native-skia', () => ({}));
jest.mock('../../src/features/pocket/Sprite', () => ({}));
jest.mock('../../src/features/pocket/Speech', () => ({}));
jest.mock('../../src/features/pocket/Sakuga', () => ({}));
jest.mock('../../src/features/pocket/Lighting', () => ({}));
jest.mock('../../src/features/pocket/QuietHours', () => ({}));
jest.mock('../../src/ui/Canvas', () => ({}));
const { nextTreat, routeAcross } = jest.requireActual<typeof import('../../src/features/pocket/Treats')>('../../src/features/pocket/Treats');

describe('rare treats', () => {
  it('never repeats the last one, and keeps the sky outdoors', () => {
    for (let i = 0; i < 60; i++) {
      expect(nextTreat('parade', false, false)).not.toBe('parade');
      expect(['parade', 'balloons']).toContain(nextTreat(undefined, true, true));
      expect(nextTreat('parade', false, true)).not.toBe('rainbow');
    }
  });
  it.each(templates.map(({ name }, i) => [name, i] as const))('has a way for a parade right across %s', (_name, theme) => {
    const route = routeAcross(walkingMap(theme));
    expect(route.length).toBeGreaterThan(1);
    expect(route.at(-1)!.x - route[0]!.x).toBeGreaterThan(0.3);
  });
});
