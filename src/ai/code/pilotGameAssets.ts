import pilotAssetManifest from './pilotAssetManifest.json';
import type { CodeGameAssets } from '../../types/code-game/SwizzleGameAPI';

export const pilotGameAssets = new Map(pilotAssetManifest.map((entry) => [entry.game, entry]));

export function buildPilotGameAssets(filename: string, publicAssetsRoot: URL): CodeGameAssets {
  const entry = pilotGameAssets.get(filename);
  if (!entry) return { background: null, objects: [], audio: { bgm: null, se: [] } };

  return {
    background: entry.image ? {
      id: entry.image.id,
      name: entry.image.usage,
      storageUrl: new URL(entry.image.file, publicAssetsRoot).href,
    } : null,
    objects: [],
    audio: {
      bgm: null,
      se: [{ id: entry.audio.id, storageUrl: new URL(entry.audio.file, publicAssetsRoot).href }],
    },
  };
}
