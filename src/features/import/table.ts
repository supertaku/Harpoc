export type Table = { header: string[]; rows: string[][] };
export const mostRows = 2000;

function separatorOf(text: string) {
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const c of text) {
    if (c === '"') quoted = !quoted;
    else if (!quoted && (c === '\n' || c === '\r')) break;
    else if (!quoted && c in counts) counts[c as keyof typeof counts]++;
  }
  return (Object.keys(counts) as (keyof typeof counts)[]).reduce((best, c) => (counts[c] > counts[best] ? c : best));
}

/** Reads a password file exactly as written: quotes, commas and line breaks inside a value survive. Nothing when it is cut off. */
export function readTable(input: string): Table | undefined {
  const text = input.replace(/^\ufeff/, '');
  const separator = separatorOf(text);
  const rows: string[][] = [];
  let row: string[] = [], value = '', quoted = false, i = 0;
  const endValue = () => { row.push(value); value = ''; };
  const endRow = () => {
    endValue();
    if (row.some((cell) => cell.trim())) rows.push(row);
    row = [];
  };
  while (i < text.length) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i + 1] === '"') { value += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !value) quoted = true;
    else if (c === separator) endValue();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else value += c;
    i++;
  }
  if (quoted) return undefined;
  if (value || row.length) endRow();
  const [header, ...rest] = rows;
  if (!header || header.length < 2) return undefined;
  return { header, rows: rest };
}
