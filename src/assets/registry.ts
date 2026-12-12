import type {
  AnimationDefinition,
  AssetDefinition,
  AssetManifest,
  AssetProvider,
  AssetResolution,
} from './types';
import { AssetManifestValidationError } from './providers/manifestAssetProvider';
import { validateAssetManifest } from './validation/manifest';

/** Selects one provider and applies manifest-defined fallbacks for semantic IDs. */
export class AssetRegistry {
  private selection: { provider: AssetProvider; manifest: AssetManifest } | undefined;

  async selectProvider(provider: AssetProvider): Promise<void> {
    const manifest = await provider.loadManifest();
    const issues = validateAssetManifest(manifest);
    if (issues.length > 0) {
      throw new AssetManifestValidationError(issues);
    }

    this.selection = { provider, manifest };
  }

  getActiveManifest(): AssetManifest {
    const selection = this.selection;
    if (!selection) {
      throw new Error('No asset provider is selected. Call selectProvider() before resolving assets.');
    }

    return selection.manifest;
  }

  getAnimationDefinitions(): readonly AnimationDefinition[] {
    const selection = this.selection;
    if (!selection) {
      throw new Error('No asset provider is selected. Call selectProvider() before resolving assets.');
    }

    return selection.manifest.animations ?? [];
  }

  resolve(id: string): AssetResolution {
    const selection = this.selection;
    if (!selection) {
      throw new Error('No asset provider is selected. Call selectProvider() before resolving assets.');
    }

    const { provider, manifest } = selection;
    const definition = provider.resolveAsset(id);
    if (definition) {
      return this.result(id, definition, provider.id, false);
    }

    const category = id.split('.')[0];
    const categoryFallbackId = category ? manifest.fallbacks[category] : undefined;
    const categoryFallback = categoryFallbackId ? provider.resolveAsset(categoryFallbackId) : undefined;
    if (categoryFallback) {
      return this.result(id, categoryFallback, provider.id, true);
    }

    const defaultFallback = provider.resolveAsset(manifest.fallbacks.default);
    return this.result(id, defaultFallback, provider.id, true);
  }

  private result(
    requestedId: string,
    definition: AssetDefinition | undefined,
    providerId: string,
    usedFallback: boolean,
  ): AssetResolution {
    return { requestedId, definition, providerId, usedFallback };
  }
}
