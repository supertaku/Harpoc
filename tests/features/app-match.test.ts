import { describe, expect, it } from '@jest/globals';
import { matchApps } from '../../src/features/pocket/appMatch';

const apps = ['BDO Online', 'BDO Pay', 'Calendar', 'Face Yoga', 'Facebook', 'Facebook Lite', 'GCash', 'Messenger', 'X', 'Yahoo Mail'].map((label) =>
  ({ label, packageName: 'com.example.' + label.toLowerCase().replace(/ /g, ''), signers: 'made-up' }));
const found = (name: string) => matchApps(name, apps).map(({ label }) => label);

describe('Apps that sound like a login', () => {
  it.each([
    ['Facebook', ['Facebook', 'Facebook Lite']], ['facebook', ['Facebook', 'Facebook Lite']], ['My Facebook account', ['Facebook']],
    ['face', ['Facebook', 'Face Yoga', 'Facebook Lite']], ['BDO', ['BDO Pay', 'BDO Online']], ['mail', ['Yahoo Mail']], ['g-cash', []], ['Gcash!', ['GCash']],
    ['Library card', []], ['x', []], ['', []], ['  ', []], ['🏦', []],
  ])('“%s” offers %j', (name, labels) => expect(found(name)).toEqual(labels));
  it('offers only a few, and both when two apps share a name', () => {
    const twins = [...apps, { label: 'Facebook', packageName: 'com.fake.facebook', signers: 'someone else' }];
    expect(matchApps('Facebook', twins).map(({ packageName }) => packageName)).toEqual(['com.example.facebook', 'com.fake.facebook', 'com.example.facebooklite']);
  });
});
