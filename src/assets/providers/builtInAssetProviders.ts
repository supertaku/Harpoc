import alternateManifest from '../../../assets/manifests/alternate.json';
import limezuManifest from '../../../assets/manifests/limezu.json';
import placeholderManifest from '../../../assets/manifests/placeholder.json';
import { premiumAssetPackReady } from '../premiumAssetBundle';
import { ManifestAssetProvider } from './manifestAssetProvider';

export const placeholderAssetProvider = new ManifestAssetProvider(placeholderManifest);
export const alternateAssetProvider = new ManifestAssetProvider(alternateManifest);
export const limezuAssetProvider = premiumAssetPackReady
  ? new ManifestAssetProvider(limezuManifest)
  : undefined;
