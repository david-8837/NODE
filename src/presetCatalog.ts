export type { PresetCatalogAction, PresetCatalogEntry } from './presets/types';
import type { PresetCatalogEntry } from './presets/types';
import { CODING_PRESETS } from './presets/coding';
import { CREATIVE_PRESETS } from './presets/creative';
import { PRODUCTIVITY_PRESETS } from './presets/productivity';
import { MEDIA_PRESETS } from './presets/media';
import { SYSTEM_AND_AI_PRESETS } from './presets/systemAndAi';

// Shared source data for the preset cards and their installed key bindings.
export const PRESET_CATALOG: readonly PresetCatalogEntry[] = [
  ...CODING_PRESETS,
  ...CREATIVE_PRESETS,
  ...PRODUCTIVITY_PRESETS,
  ...MEDIA_PRESETS,
  ...SYSTEM_AND_AI_PRESETS,
];
