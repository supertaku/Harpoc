import { describe, expect, it } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// One plain word for each thing. See GLOSSARY.md.
const banned = /\b(vaults?|residents?|credentials?|biometrics?|biometric|summon(ed)?|enroll|districts?|badges?|identit(y|ies)|autofill|provider|encrypt(ed|ion)?|payload|invalid|session|database|authenticate|unavailable|unlink(ed)?|exit)\b/i;
// Exact names that other apps show on screen.
const allowed = ['Autofill using another service', 'Autofill using Google', 'Settings, then Vault', 'Export vault'];

const root = path.join(__dirname, '../..');
const folders = ['src/features/pocket', 'src/features/customization', 'src/features/credits', 'src/features/howto', 'src/features/import'];
const shown = /^(label|title|text|placeholder|accessibilityLabel|copy|message|action|promptMessage)$/;

function visibleText(file: string) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const literals = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) found.push(node.text);
    ts.forEachChild(node, literals);
  };
  const walk = (node: ts.Node) => {
    if (ts.isJsxText(node)) found.push(node.text);
    else if (ts.isJsxAttribute(node) && shown.test(node.name.getText()) && node.initializer) literals(node.initializer);
    else if (ts.isPropertyAssignment(node) && (shown.test(node.name.getText()) || /^(question|steps|say|toast|words)$/.test(node.name.getText()))) literals(node.initializer);
    else if (ts.isCallExpression(node) && /^(Alert\.alert|say|message|setMessage)$/.test(node.expression.getText())) node.arguments.forEach(literals);
    else if (ts.isStringLiteralLike(node) && /\s/.test(node.text.trim()) && /^[A-Z]/.test(node.text)) found.push(node.text);
    ts.forEachChild(node, walk);
  };
  walk(source);
  return found;
}
const clean = (text: string) => allowed.reduce((value, name) => value.replaceAll(name, ''), text);

describe('words people see', () => {
  const files = [
    path.join(root, 'src/copy.ts'),
    ...folders.flatMap((folder) => readdirSync(path.join(root, folder)).filter((name) => name.endsWith('.tsx') || /howto|import/.test(folder)).map((name) => path.join(root, folder, name))),
  ];
  it.each(files.map((file) => [path.relative(root, file), file]))('%s stays plain', (_name, file) => {
    const texts = file.endsWith('copy.ts')
      ? [...readFileSync(file, 'utf8').matchAll(/(['`])((?:(?!\1).)+)\1/g)].map((match) => match[2]!) : visibleText(file);
    expect(texts.map(clean).filter((text) => banned.test(text))).toEqual([]);
  });

  it('Android’s own Harpoc screens stay plain', () => {
    const xml = readFileSync(path.join(root, 'modules/harpoc-feedback/android/src/main/res/values/strings.xml'), 'utf8');
    const texts = [...xml.matchAll(/<(?:string|item)[^>]*>([^<]+)</g)].map((match) => match[1]!);
    expect(texts.length).toBeGreaterThan(50);
    expect(texts.filter((text) => banned.test(text))).toEqual([]);
  });
});
