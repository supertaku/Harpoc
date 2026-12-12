import type { ResidentId } from '../../contracts/world';

export interface SearchableResident {
  readonly id: ResidentId;
  readonly serviceName: string;
  readonly accountLabel: string;
}

export interface ResidentSearchResult {
  readonly id: ResidentId;
  readonly serviceName: string;
  readonly accountLabel: string;
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isOneTypoAway(query: string, candidate: string): boolean {
  if (query === candidate || Math.abs(query.length - candidate.length) > 1) return false;

  let queryIndex = 0;
  let candidateIndex = 0;
  let edits = 0;

  while (queryIndex < query.length && candidateIndex < candidate.length) {
    if (query[queryIndex] === candidate[candidateIndex]) {
      queryIndex += 1;
      candidateIndex += 1;
      continue;
    }

    edits += 1;
    if (edits > 1) return false;

    if (
      queryIndex + 1 < query.length
      && candidateIndex + 1 < candidate.length
      && query[queryIndex] === candidate[candidateIndex + 1]
      && query[queryIndex + 1] === candidate[candidateIndex]
    ) {
      queryIndex += 2;
      candidateIndex += 2;
    } else if (query.length === candidate.length) {
      queryIndex += 1;
      candidateIndex += 1;
    } else if (query.length > candidate.length) {
      queryIndex += 1;
    } else {
      candidateIndex += 1;
    }
  }

  if (queryIndex < query.length || candidateIndex < candidate.length) edits += 1;
  return edits === 1;
}

function matchRank(query: string, resident: SearchableResident): number | null {
  const labels = [normalize(resident.serviceName), normalize(resident.accountLabel)];

  if (labels.some((label) => label === query)) return 0;
  if (labels.some((label) => label.startsWith(query))) return 1;
  if (labels.some((label) => label.includes(query))) return 2;
  const queryTokens = query.split(' ');
  if (queryTokens.some((token) => token.length < 2 || /^\d+$/.test(token))) return null;
  if (query.length < 3) return null;

  const queryWords = queryTokens;
  const labelWords = labels.flatMap((label) => label.split(' '));
  const isFuzzyMatch = labels.some((label) => isOneTypoAway(query, label))
    || (queryWords.length === 1 && labelWords.some((word) => isOneTypoAway(query, word)));

  return isFuzzyMatch ? 3 : null;
}

export function searchResidents(
  residents: readonly SearchableResident[],
  query: string,
): ResidentSearchResult[] {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];

  return residents
    .map((resident, index) => ({
      resident,
      index,
      rank: matchRank(normalizedQuery, resident),
    }))
    .filter((result): result is typeof result & { readonly rank: number } => result.rank !== null)
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map(({ resident }) => ({
      id: resident.id,
      serviceName: resident.serviceName,
      accountLabel: resident.accountLabel,
    }));
}
