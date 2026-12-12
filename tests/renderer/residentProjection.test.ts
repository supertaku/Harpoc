import { describe, expect, it } from '@jest/globals';
import type { Appearance } from '../../src/contracts/appearance';
import type { ResidentDisplayData } from '../../src/contracts/world';
import { projectResidentForRenderer } from '../../src/engine/renderer/residentProjection';

const demoAppearance: Appearance = {
  id: 'fictional-appearance',
  bodyAssetId: 'character.body.standard',
  topAssetId: 'character.top.casual',
  pantsAssetId: 'character.pants.jeans',
  footwearAssetId: 'character.footwear.sneakers',
};

const demoResident: ResidentDisplayData = {
  id: 'fictional-mail-resident',
  accountId: 'fictional-mail-account',
  serviceName: 'Example Mail',
  accountLabel: 'Personal email',
  appearanceId: 'fictional-appearance',
  position: { x: 144, y: 276 },
  direction: 'south',
  familyId: 'fictional-family',
};

describe('projectResidentForRenderer', () => {
  it('passes only the renderer allowlist and uses the explicit fictional badge label', () => {
    const projected = projectResidentForRenderer(demoResident, demoAppearance);

    expect(projected).toEqual({
      id: 'fictional-mail-resident',
      appearanceId: 'fictional-appearance',
      appearance: demoAppearance,
      position: { x: 144, y: 276 },
      badgeLabel: 'Example Mail',
    });
    expect(Object.keys(projected).sort()).toEqual([
      'appearance',
      'appearanceId',
      'badgeLabel',
      'id',
      'position',
    ]);
    expect(projected).not.toHaveProperty('accountId');
    expect(projected).not.toHaveProperty('familyId');
    expect(projected).not.toHaveProperty('accountLabel');
    expect(projected).not.toHaveProperty('serviceName');
    expect(projected).not.toHaveProperty('direction');
    expect(projected.id).toBe(demoResident.id);
    expect(projected.appearance).toBe(demoAppearance);
  });

  it('adds only the focused interaction effect when requested', () => {
    const projected = projectResidentForRenderer(demoResident, demoAppearance, true);

    expect(projected).toEqual({
      id: 'fictional-mail-resident',
      appearanceId: 'fictional-appearance',
      appearance: demoAppearance,
      position: { x: 144, y: 276 },
      badgeLabel: 'Example Mail',
      interactionEffect: 'focused',
    });
    expect(Object.keys(projected).sort()).toEqual([
      'appearance',
      'appearanceId',
      'badgeLabel',
      'id',
      'interactionEffect',
      'position',
    ]);
  });
});
