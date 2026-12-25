import { describe, expect, it } from '@jest/globals';
import { whySilent } from '../../src/features/pocket/hearing';

const loud = { ringer: 'normal', volume: 0.6, resting: false };

describe('why nothing is heard', () => {
  it('says nothing when sounds can be heard', () => {
    expect(whySilent(loud, false)).toBe('');
    expect(whySilent(undefined, false)).toBe('');
  });
  it('names the first thing in the way', () => {
    expect(whySilent({ ...loud, ringer: 'silent', volume: 0 }, true)).toMatch('on silent');
    expect(whySilent({ ...loud, ringer: 'silent', resting: true }, true)).toMatch('Do Not Disturb');
    expect(whySilent({ ...loud, volume: 0 }, false)).toMatch('at zero');
    expect(whySilent({ ...loud, volume: 0.1 }, false)).toMatch('very low');
  });
  it('blames vibrate only while sounds on vibrate is off', () => {
    expect(whySilent({ ...loud, ringer: 'vibrate' }, false)).toMatch('on vibrate');
    expect(whySilent({ ...loud, ringer: 'vibrate' }, true)).toBe('');
  });
});
