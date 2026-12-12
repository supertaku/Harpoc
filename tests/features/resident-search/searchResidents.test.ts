import { describe, expect, it } from '@jest/globals';
import type { SearchableResident } from '../../../src/features/resident-search/searchResidents';
import { searchResidents } from '../../../src/features/resident-search/searchResidents';

const residents: readonly SearchableResident[] = [
  { id: 'demo-resident-mail', serviceName: 'Acme Mail', accountLabel: 'Personal' },
  { id: 'demo-resident-workmail', serviceName: 'Acme Mail', accountLabel: 'Work' },
  { id: 'demo-resident-library', serviceName: 'Northstar Library', accountLabel: 'Reader' },
  { id: 'demo-resident-games', serviceName: 'Cobalt Games', accountLabel: 'Player' },
];

describe('fictional Resident search', () => {
  it('matches service and account labels case-insensitively, including exact and substring matches', () => {
    expect(searchResidents(residents, 'ACME MAIL').map(({ id }) => id)).toEqual([
      'demo-resident-mail',
      'demo-resident-workmail',
    ]);
    expect(searchResidents(residents, 'NORTHSTAR').map(({ id }) => id)).toEqual([
      'demo-resident-library',
    ]);
  });

  it('ranks an exact label ahead of a single-edit typo match', () => {
    const candidates: readonly SearchableResident[] = [
      { id: 'demo-resident-typo', serviceName: 'Gmaill', accountLabel: 'Old inbox' },
      { id: 'demo-resident-exact', serviceName: 'Gmail', accountLabel: 'Inbox' },
      { id: 'demo-resident-unrelated', serviceName: 'Cobalt Games', accountLabel: 'Player' },
    ];

    expect(searchResidents(candidates, 'Gmail').map(({ id }) => id)).toEqual([
      'demo-resident-exact',
      'demo-resident-typo',
    ]);
  });

  it('finds common one-edit and adjacent-transposition misspellings ahead of unrelated Residents', () => {
    expect(searchResidents(residents, 'Acm Mail').map(({ id }) => id)).toEqual([
      'demo-resident-mail',
      'demo-resident-workmail',
    ]);
    expect(searchResidents(residents, 'Nrothstar').map(({ id }) => id)).toEqual([
      'demo-resident-library',
    ]);
  });

  it('uses accountLabel to distinguish fictional Residents with the same service name', () => {
    expect(searchResidents(residents, 'work')).toEqual([
      { id: 'demo-resident-workmail', serviceName: 'Acme Mail', accountLabel: 'Work' },
    ]);
  });

  it('preserves input order for equal-ranked matches and returns no results for a blank query', () => {
    const reversedDuplicates = [residents[1], residents[0]] as const;

    expect(searchResidents(reversedDuplicates, 'mail').map(({ id }) => id)).toEqual([
      'demo-resident-workmail',
      'demo-resident-mail',
    ]);
    expect(searchResidents(residents, '  \n  ')).toEqual([]);
  });

  it('neither searches excluded account metadata nor returns it in results', () => {
    const residentWithExcludedMetadata = {
      id: 'demo-resident-safe',
      serviceName: 'CloudPost',
      accountLabel: 'Personal',
      accountId: 'excluded-account-marker',
      familyId: 'excluded-family-marker',
      username: 'excluded-username-marker',
      email: 'excluded-email-marker',
      credential: 'excluded-credential-marker',
    };

    expect(searchResidents([residentWithExcludedMetadata], 'excluded-account-marker')).toEqual([]);
    expect(searchResidents([residentWithExcludedMetadata], 'CloudPost')).toEqual([
      { id: 'demo-resident-safe', serviceName: 'CloudPost', accountLabel: 'Personal' },
    ]);
  });
});
