/** Turn a semantic appearance or palette ID into a concise visible label. */
export function assetLabel(id: string): string {
  const numbered = /^character\.(body\.adult-tone|eyes\.adult-variant|outfit\.full\.style)-(\d+)$/.exec(id);
  if (numbered) {
    const name = id.startsWith('character.body') ? 'Tone' : id.startsWith('character.eyes') ? 'Eyes' : 'Outfit';
    return name + ' ' + numbered[2];
  }
  const clothes = /^character\.outfit\.full\.style-(\d+)\.variant-(\d+)$/.exec(id);
  if (clothes) return `Outfit ${clothes[1]} ${'ABCDEFG'[Number(clothes[2]) - 1]}`;
  const hair = /^character\.hair\.style-(\d+)\.variant-(\d+)$/.exec(id);
  if (hair) return 'Cut ' + hair[1] + ' ' + 'ABCDEFG'[Number(hair[2]) - 1];
  const suffix = id.split('.').slice(2).filter((part) => part !== 'palette');
  const words = suffix.length > 0 ? suffix : id.split('.').filter((part) => part !== 'palette');
  return words.map((word) => `${word[0]?.toUpperCase() ?? ''}${word.slice(1)}`).join(' ');
}
