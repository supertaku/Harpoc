import { describe, expect, it } from '@jest/globals';
import { parseVault } from '../../src/features/demo/vaultDocument';
import { markers, templates } from '../../src/features/pocket/model';
import samples from '../vault-samples/samples.json';

// tests/vault-samples/VaultFormatTest.kt runs the same file through the Kotlin checks.
describe('saved logins format', () => {
  it.each(samples.good.map(({ name, doc }) => [name, doc]))('opens: %s', (_, doc) => {
    expect(parseVault(JSON.stringify(doc))).toEqual(doc);
  });
  it.each(samples.bad.map(({ name, doc }) => [name, doc]))('refuses: %s', (_, doc) => {
    expect(() => parseVault(JSON.stringify(doc))).toThrow();
  });
  it.each([...samples.repairable, ...samples.upgrade].map(({ name, doc, result }) => [name, doc, result]))(
    'converts without losing anything: %s', (_, doc, result) => {
      expect(parseVault(JSON.stringify(doc))).toEqual(result);
    });
  it('matches the limits written in VaultFormat.kt', () => {
    expect(templates).toHaveLength(17);
    expect(markers).toHaveLength(5);
  });
});
