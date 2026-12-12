import type { AssetDefinition, AssetManifest, AssetProvider } from '../types';
import { validateAssetManifest, type ValidationIssue } from '../validation/manifest';

export class AssetManifestValidationError extends Error {
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(`Asset manifest is invalid: ${issues.map((issue) => `${issue.path}: ${issue.message}`).join('; ')}`);
    this.name = 'AssetManifestValidationError';
    this.issues = issues;
  }
}

/** Provides semantic asset definitions from one validated, metadata-only manifest. */
export class ManifestAssetProvider implements AssetProvider {
  readonly id: string;
  private readonly manifest: AssetManifest;
  private readonly definitions: ReadonlyMap<string, AssetDefinition>;

  constructor(input: unknown) {
    const issues = validateAssetManifest(input);
    if (issues.length > 0) {
      throw new AssetManifestValidationError(issues);
    }

    const manifest = input as AssetManifest;
    this.id = manifest.pack.id;
    this.manifest = manifest;
    this.definitions = new Map(manifest.assets.map((definition) => [definition.id, definition]));
  }

  async loadManifest(): Promise<AssetManifest> {
    return this.manifest;
  }

  resolveAsset(id: string): AssetDefinition | undefined {
    return this.definitions.get(id);
  }
}
