import { describe, expect, it } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-require-imports */
const babel = require('@babel/core') as typeof import('@babel/core');

const files = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? files(join(folder, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(folder, entry.name)] : []);
// What every JavaScript world has by itself.
const everywhere = new Set(['Math', 'Object', 'Array', 'Number', 'String', 'Boolean', 'JSON', 'Map', 'Set', 'Date', 'Error', 'Infinity', 'NaN', 'undefined', 'global', 'globalThis', 'console', 'performance',
  'requestAnimationFrame', 'cancelAnimationFrame', 'isNaN', 'parseFloat', 'parseInt', 'Symbol', 'Promise', 'Float32Array', 'Uint8Array', 'arguments']);

/** The pieces of a file that run on the drawing thread, as they are sent there, and every name each one uses but doesn't have. */
function missing(filename: string, source: string) {
  const built = babel.transformSync(source, { filename, babelrc: false, configFile: false, presets: ['babel-preset-expo'], caller: { name: 'metro', platform: 'android' } as never, ast: true, code: false })!.ast!;
  const pieces: string[] = [], lost: string[] = [];
  babel.traverse(built, {
    ObjectProperty({ node: { key, value } }) {
      if (key.type === 'Identifier' && key.name === 'code' && value.type === 'StringLiteral') pieces.push(value.value);
    },
  });
  for (const piece of pieces) babel.traverse(babel.parseSync('(' + piece.replace(/;$/, '') + ')', { babelrc: false, configFile: false })!, {
    Program({ scope }) { lost.push(...Object.keys((scope as unknown as { globals: object }).globals).filter((name) => !everywhere.has(name) && !name.startsWith('_'))); },
  });
  return { pieces: pieces.length, lost };
}

// Movement and drawing run in their own small JavaScript world. A name used only as a default in a function's first
// line is not sent along: the browser doesn't mind, but Harpoc crashes on a phone.
describe('the drawing thread', () => {
  it('notices a name that would be missing there', () => {
    const line = (body: string) => `import { StrokeCap } from '@shopify/react-native-skia';\nexport const line = ${body};`;
    expect(missing(__filename, line("(cap = StrokeCap.Butt) => { 'worklet'; return cap; }")).lost).toEqual(['StrokeCap']);
    expect(missing(__filename, line("(cap) => { 'worklet'; return cap ?? StrokeCap.Butt; }")).lost).toEqual([]);
  });
  const moving = files('src').filter((name) => /'worklet'|useAnimatedStyle|useFrameCallback|useDerivedValue|useAnimatedReaction|useAnimatedProps/.test(readFileSync(name, 'utf8')));
  it.each(moving.map((name) => [name.replaceAll('\\', '/')]))('gets everything it uses from %s', (name) => {
    const { pieces, lost } = missing(join(process.cwd(), name), readFileSync(name, 'utf8'));
    expect(pieces).toBeGreaterThan(0);
    expect(lost).toEqual([]);
  });
});
