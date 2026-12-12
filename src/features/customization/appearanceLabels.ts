/** Turn a semantic appearance or palette ID into a concise visible label. */
export function assetLabel(id: string): string {
  const suffix = id.split('.').slice(2).filter((part) => part !== 'palette');
  const words = suffix.length > 0 ? suffix : id.split('.').filter((part) => part !== 'palette');
  return words.map((word) => `${word[0]?.toUpperCase() ?? ''}${word.slice(1)}`).join(' ');
}
