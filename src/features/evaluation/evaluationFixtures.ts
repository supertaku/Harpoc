import type { ResidentDisplayData, ResidentId, Vector2 } from '../../contracts/world';

export const EVALUATION_FIXTURE_COUNTS = {
  empty: 0,
  small: 10,
  normal: 36,
  dense: 120,
} as const;

export type EvaluationFixtureId = keyof typeof EVALUATION_FIXTURE_COUNTS;
const EVALUATION_FIXTURE_IDS = new Set<string>(Object.keys(EVALUATION_FIXTURE_COUNTS));

interface FictionalService {
  readonly serviceName: string;
  readonly accountLabels: readonly string[];
}

const FICTIONAL_SERVICES: readonly FictionalService[] = [
  { serviceName: 'Example Mail', accountLabels: ['Personal email', 'Work email', 'Archive inbox'] },
  { serviceName: 'Example Social', accountLabels: ['Personal social', 'Work social'] },
  { serviceName: 'Example Video', accountLabels: ['Streaming account', 'Family streaming'] },
  { serviceName: 'Example Code', accountLabels: ['Development account', 'Open-source account'] },
  { serviceName: 'Example Office', accountLabels: ['Work account', 'Project account'] },
  { serviceName: 'Example Games', accountLabels: ['Games account', 'Family games'] },
  { serviceName: 'Example Library', accountLabels: ['Reading account', 'Research account'] },
  { serviceName: 'Example Shop', accountLabels: ['Shopping account', 'Household orders'] },
  { serviceName: 'Example Bank', accountLabels: ['Savings account', 'Everyday account'] },
  { serviceName: 'Example Travel', accountLabels: ['Travel account', 'Work travel'] },
];

export function isEvaluationFixtureId(value: unknown): value is EvaluationFixtureId {
  return typeof value === 'string' && EVALUATION_FIXTURE_IDS.has(value);
}

/** Create stable, display-only fictional residents for device evaluation. */
export function createEvaluationResidents(
  fixture: EvaluationFixtureId,
  spawn: Vector2,
): readonly ResidentDisplayData[] {
  const count = EVALUATION_FIXTURE_COUNTS[fixture];
  return Array.from({ length: count }, (_, index) => {
    const service = FICTIONAL_SERVICES[index % FICTIONAL_SERVICES.length]!;
    const accountCycle = Math.floor(index / FICTIONAL_SERVICES.length);
    const baseAccountLabel = service.accountLabels[accountCycle % service.accountLabels.length]
      ?? `${service.serviceName.replace('Example ', '')} account ${accountCycle + 1}`;
    const accountLabel = count > FICTIONAL_SERVICES.length
      ? `${baseAccountLabel} ${accountCycle + 1}`
      : baseAccountLabel;
    const id = `evaluation-${fixture}-resident-${String(index + 1).padStart(3, '0')}` as ResidentId;

    return {
      id,
      accountId: `evaluation-${fixture}-account-${String(index + 1).padStart(3, '0')}`,
      serviceName: service.serviceName,
      accountLabel,
      appearanceId: `evaluation-appearance-${String((index % 16) + 1).padStart(2, '0')}`,
      position: { x: spawn.x, y: spawn.y },
      direction: ['south', 'west', 'north', 'east'][index % 4] as ResidentDisplayData['direction'],
      familyId: `evaluation-family-${String(Math.floor(index / 4) + 1).padStart(2, '0')}`,
    };
  });
}

/** A repeatable PRNG factory keyed by a fictional fixture ID. */
export function createEvaluationRandom(seedText: string): () => number {
  let state = 0x811c9dc5;
  for (let index = 0; index < seedText.length; index += 1) {
    state ^= seedText.charCodeAt(index);
    state = Math.imul(state, 0x01000193) >>> 0;
  }

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}
