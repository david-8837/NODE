import {
  GRID_MACRO_ENCODER_SLOT,
  GRID_MACRO_KEY_SLOTS,
} from './deviceLayout';
import {
  MAX_LAYER_COUNT,
  MAX_PROFILE_COUNT,
  PROFILE_FILE_STORAGE_KEY,
  profileFileTools,
} from './profileFiles';
import {
  INITIAL_LAYER_1,
  type CustomItemsByTab,
  type EncoderSubActionId,
  type EncoderSubBinding,
  type KeyAssignment,
  type LayerKeymap,
  type MappingTabId,
  type ProfileData,
} from './presetLibrary';

export interface PersistedAppProfileState {
  profiles: ProfileData[];
  activeProfileIndex: number;
  customItems: CustomItemsByTab;
}

export const INITIAL_PROFILES: ProfileData[] = [
  {
    id: 'default',
    name: 'Default Profile',
    color: '#0051ff',
    layers: [INITIAL_LAYER_1],
  },
];

export const TIPS = [
  {
    lines: ['Actions can contain other', 'actions or smart-actions'],
    dot: 0,
  },
  {
    lines: [
      'You can switch to another layer',
      'when holding a key by assigning',
      'a temp-layer to it',
    ],
    dot: 1,
  },
  {
    lines: ['You can open your favorite app', 'with a smart-action'],
    dot: 1,
  },
  {
    lines: ['Multiactions can contain actions', 'and smart-actions'],
    dot: 1,
  },
  {
    lines: ['If you need more layers you can', 'create another profile'],
    dot: 2,
  },
  {
    lines: ['You can assign icons to actions,', 'multiactions and smart-actions'],
    dot: 2,
  },
];

export function isRecordValue(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function normalizeProfileForEditor(profile: ProfileData): ProfileData {
  const defaultEncoder = INITIAL_LAYER_1[GRID_MACRO_ENCODER_SLOT];
  const rawLayers = Array.isArray(profile.layers) && profile.layers.length > 0
    ? profile.layers.slice(0, MAX_LAYER_COUNT)
    : [INITIAL_LAYER_1];
  const layers = rawLayers.map((layer) => {
    const normalized = { ...INITIAL_LAYER_1, ...layer } as LayerKeymap;
    const rawSlots = (layer as Record<string, unknown>).slots as Record<string, unknown> | undefined;
    for (const slot of GRID_MACRO_KEY_SLOTS) {
      const incoming = (layer[slot] as unknown) ?? (rawSlots?.[slot] as unknown);
      normalized[slot] = {
        ...INITIAL_LAYER_1[slot],
        ...(isRecordValue(incoming) ? incoming : {}),
      } as KeyAssignment;
    }

    const incomingEncoder = (layer[GRID_MACRO_ENCODER_SLOT] as unknown) ?? (rawSlots?.[GRID_MACRO_ENCODER_SLOT] as unknown);
    const encoder = isRecordValue(incomingEncoder) ? incomingEncoder : {};
    const incomingDial = (layer as Record<string, unknown>).dial;
    const incomingActions = encoder.encoderActions || (isRecordValue(incomingDial) ? incomingDial : {});
    const encoderActions = isRecordValue(incomingActions) ? incomingActions : {};
    const mergeEncoderAction = (direction: EncoderSubActionId): EncoderSubBinding => {
      const fallback = defaultEncoder.encoderActions![direction];
      const incoming = encoderActions[direction];
      return {
        ...fallback,
        ...(isRecordValue(incoming) ? incoming : {}),
      } as EncoderSubBinding;
    };
    normalized[GRID_MACRO_ENCODER_SLOT] = {
      ...defaultEncoder,
      ...encoder,
      encoderActions: {
        cw: mergeEncoderAction('cw'),
        press: mergeEncoderAction('press'),
        ccw: mergeEncoderAction('ccw'),
      },
    } as KeyAssignment;
    return normalized;
  });

  return { ...profile, layers };
}

export function normalizeCustomItemsForEditor(items: CustomItemsByTab): CustomItemsByTab {
  const normalizeTab = (tab: Exclude<MappingTabId, 'Basic'>) =>
    items[tab].map((item) => ({
      ...item,
      macropadLabel: item.macropadLabel?.trim() ? item.macropadLabel : item.main,
    }));

  return {
    Action: normalizeTab('Action'),
    'Multi-A': normalizeTab('Multi-A'),
    'Smart-A': normalizeTab('Smart-A'),
  };
}

export function loadSavedProfileState(): PersistedAppProfileState | null {
  if (typeof window === 'undefined' || !profileFileTools) return null;

  try {
    const text = window.localStorage.getItem(PROFILE_FILE_STORAGE_KEY);
    if (!text) return null;

    const saved = JSON.parse(text) as Record<string, unknown>;
    if (!saved || typeof saved !== 'object' || !Array.isArray(saved.profiles)) return null;
    const savedProfiles = saved.profiles.slice(0, MAX_PROFILE_COUNT);

    // New profiles may be saved before the user types a name. Validate the
    // stored state with the same schema as imports, using a temporary display
    // name and restoring the intentional blank name after validation.
    const profilesForValidation = savedProfiles.map((profile) => {
      if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return profile;
      const candidate = profile as Record<string, unknown>;
      const boundedLayers = Array.isArray(candidate.layers)
        ? candidate.layers.slice(0, MAX_LAYER_COUNT)
        : candidate.layers;
      return typeof candidate.name === 'string' && candidate.name.trim()
        ? { ...candidate, layers: boundedLayers }
        : { ...candidate, name: 'Untitled Profile', layers: boundedLayers };
    });
    const parsed = profileFileTools.parse(JSON.stringify({
      ...saved,
      profiles: profilesForValidation,
    }));

    parsed.profiles.forEach((profile, index) => {
      const original = savedProfiles[index];
      if (!original || typeof original !== 'object' || Array.isArray(original)) return;
      const originalName = (original as Record<string, unknown>).name;
      if (typeof originalName === 'string' && !originalName.trim()) {
        profile.name = originalName;
      }
    });

    return {
      profiles: (parsed.profiles as unknown as ProfileData[]).map(normalizeProfileForEditor),
      activeProfileIndex: parsed.activeProfileIndex,
      customItems: normalizeCustomItemsForEditor(
        parsed.customItems as unknown as CustomItemsByTab
      ),
    };
  } catch {
    return null;
  }
}
