import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import {
  cleanReferenceConflicts,
  findReferenceConflicts,
  referencesAtOrAfter,
  type ReferenceConflict,
} from '../referenceSafety';
import {
  getNextProfileDefaultName,
  MAX_LAYER_COUNT,
  MAX_PROFILE_COUNT,
  profileFileTools,
} from '../profileFiles';
import {
  INITIAL_LAYER_1,
  isPresetInstalledInProfile,
  type BasicTileItem,
  type CustomItemsByTab,
  type KeySlotId,
  type LayerKeymap,
  type PresetItem,
  type ProfileData,
} from '../presetLibrary';
import {
  normalizeCustomItemsForEditor,
  normalizeProfileForEditor,
} from '../profilePersistence';
import type { EncoderSubActionId } from '../presetLibrary';

export interface ReferenceConflictModalState {
  open: boolean;
  kind: 'layer' | 'profile';
  targetIndex: number;
  targetName: string;
  conflicts: ReferenceConflict[];
}

export interface UseProfileManagerOptions {
  profiles: ProfileData[];
  setProfiles: Dispatch<SetStateAction<ProfileData[]>>;
  activeProfileIndex: number;
  currentProfile: ProfileData;
  activeLayerIndex: number;
  customItemsByTab: CustomItemsByTab;
  setCustomItemsByTab: Dispatch<SetStateAction<CustomItemsByTab>>;
  pushState: (nextProfiles: ProfileData[]) => void;
  selectProfileInApp: (profileIndex: number, layerCount: number) => void;
  deviceConnected: boolean;
  triggerSyncFeedback: (status: 'syncing' | 'synced' | 'error') => void;
  requestHardwareLayer: (layerIndex: number) => Promise<boolean> | Promise<void> | void;
  setSelectedKey: Dispatch<SetStateAction<KeySlotId | null>>;
  setSelectedEncoderSub: Dispatch<SetStateAction<EncoderSubActionId | null>>;
  setLayerToolbarOpen: Dispatch<SetStateAction<boolean>>;
  setLayerDeleteConfirm: Dispatch<SetStateAction<boolean>>;
  setDeletingProfileId: Dispatch<SetStateAction<string | null>>;
  setProfileMenuOpen: Dispatch<SetStateAction<boolean>>;
  setReferenceConflictModal: Dispatch<SetStateAction<ReferenceConflictModalState | null>>;
  setPreviewPreset: Dispatch<SetStateAction<PresetItem | null>>;
  setActiveNav: Dispatch<SetStateAction<'Keymap' | 'Preset' | 'Settings'>>;
  lastSyncedConfigKeyRef: MutableRefObject<string>;
  onPresetAutoSwitchRule?: (presetId: string, presetTitle: string, targetProfileName: string, targetLayerIndex: number) => void;
  showToast: (message: string) => void;
}

/**
 * Encapsulates profile and layer CRUD operations including reference-conflict checks and import/export.
 */
export function useProfileManager({
  profiles,
  setProfiles,
  activeProfileIndex,
  currentProfile,
  activeLayerIndex,
  customItemsByTab,
  setCustomItemsByTab,
  pushState,
  selectProfileInApp,
  deviceConnected,
  triggerSyncFeedback,
  requestHardwareLayer,
  setSelectedKey,
  setSelectedEncoderSub,
  setLayerToolbarOpen,
  setLayerDeleteConfirm,
  setDeletingProfileId,
  setProfileMenuOpen,
  setReferenceConflictModal,
  setPreviewPreset,
  setActiveNav,
  lastSyncedConfigKeyRef,
  onPresetAutoSwitchRule,
  showToast,
}: UseProfileManagerOptions) {
  const handleAddLayer = () => {
    if (currentProfile.layers.length >= MAX_LAYER_COUNT) {
      showToast(`A profile can have up to ${MAX_LAYER_COUNT} layers. Remove one first.`);
      return;
    }
    const blankLayer: LayerKeymap = JSON.parse(JSON.stringify(INITIAL_LAYER_1));
    const nextProfiles = profiles.map((p, idx) =>
      idx === activeProfileIndex
        ? { ...p, layers: [...p.layers, blankLayer] }
        : p
    );
    pushState(nextProfiles);
    if (deviceConnected) {
      triggerSyncFeedback('syncing');
    }
    // Editing the new layer selects it on the device as well.
    void requestHardwareLayer(currentProfile.layers.length);
    setLayerToolbarOpen(true);
    setLayerDeleteConfirm(false);
  };

  const handleClearLayer = (layerIdx: number) => {
    const blankLayer: LayerKeymap = JSON.parse(JSON.stringify(INITIAL_LAYER_1));
    const nextProfiles = profiles.map((p, idx) =>
      idx === activeProfileIndex
        ? {
            ...p,
            layers: p.layers.map((layer, lIdx) => (lIdx === layerIdx ? blankLayer : layer)),
          }
        : p
    );
    pushState(nextProfiles);
    if (deviceConnected) {
      triggerSyncFeedback('syncing');
    }
    setSelectedKey(null);
    setSelectedEncoderSub(null);
    showToast(`Cleared Layer ${layerIdx + 1} (Undo available)`);
  };

  const handleRemoveLayer = (layerIdx: number) => {
    if (currentProfile.layers.length <= 1) {
      const resetLayer: LayerKeymap = JSON.parse(JSON.stringify(INITIAL_LAYER_1));
      const nextProfiles = profiles.map((p, idx) =>
        idx === activeProfileIndex ? { ...p, layers: [resetLayer] } : p
      );
      pushState(nextProfiles);
      if (deviceConnected) {
        triggerSyncFeedback('syncing');
      }
      setLayerDeleteConfirm(false);
      setLayerToolbarOpen(false);
      return;
    }
    const retainedLayers = currentProfile.layers.filter((_, i) => i !== layerIdx);
    if (referencesAtOrAfter(retainedLayers, 'layer', layerIdx) || referencesAtOrAfter(customItemsByTab, 'layer', layerIdx)) {
      const conflicts = findReferenceConflicts([currentProfile], customItemsByTab, 'layer', layerIdx);
      setReferenceConflictModal({
        open: true,
        kind: 'layer',
        targetIndex: layerIdx,
        targetName: `Layer ${layerIdx + 1}`,
        conflicts,
      });
      setLayerDeleteConfirm(false);
      return;
    }
    const nextProfiles = profiles.map((p, idx) =>
      idx === activeProfileIndex
        ? { ...p, layers: p.layers.filter((_, i) => i !== layerIdx) }
        : p
    );
    pushState(nextProfiles);
    if (deviceConnected) {
      triggerSyncFeedback('syncing');
    }
    void requestHardwareLayer(Math.max(0, activeLayerIndex - 1));
    setLayerDeleteConfirm(false);
  };

  const handleCleanAndDeleteLayer = (layerIdx: number) => {
    const { profiles: cleanedProfiles, customItemsByTab: cleanedCustom } = cleanReferenceConflicts(
      profiles,
      customItemsByTab,
      'layer',
      layerIdx
    );
    if (cleanedCustom) {
      setCustomItemsByTab(cleanedCustom);
    }
    const nextProfiles = (cleanedProfiles as ProfileData[]).map((p, idx) =>
      idx === activeProfileIndex
        ? { ...p, layers: p.layers.filter((_: unknown, i: number) => i !== layerIdx) }
        : p
    );
    pushState(nextProfiles);
    if (deviceConnected) {
      triggerSyncFeedback('syncing');
    }
    void requestHardwareLayer(Math.max(0, activeLayerIndex - 1));
    setReferenceConflictModal(null);
    showToast(`Cleaned references and deleted Layer ${layerIdx + 1}`);
  };

  const handleDuplicateProfile = (idx: number) => {
    if (profiles.length >= MAX_PROFILE_COUNT) {
      showToast(`A browser can store up to ${MAX_PROFILE_COUNT} profiles. Delete one first.`);
      return;
    }
    const source = profiles[idx];
    if (!source) return;
    const duplicated: ProfileData = {
      id: `prof-${Date.now()}`,
      name: `${source.name} Copy`,
      color: source.color,
      layers: JSON.parse(JSON.stringify(source.layers)),
    };
    const next = [...profiles, duplicated];
    pushState(next);
    selectProfileInApp(next.length - 1, duplicated.layers.length);
    showToast(`Duplicated "${source.name}"`);
  };

  const handleExportProfile = (idx: number) => {
    const source = profiles[idx];
    if (!source) return;
    if (!profileFileTools) {
      showToast('Profile export tools are unavailable');
      return;
    }

    const result = profileFileTools.download(source, customItemsByTab);
    if (!result.ok) {
      showToast(`Profile export failed: ${result.error || 'unknown error'}`);
      return;
    }
    showToast(`Exported "${source.name || 'Untitled Profile'}"`);
  };

  const handleAddProfile = () => {
    if (profiles.length >= MAX_PROFILE_COUNT) {
      showToast(`A browser can store up to ${MAX_PROFILE_COUNT} profiles. Delete one first.`);
      return;
    }
    const nextProf: ProfileData = {
      id: `prof-${Date.now()}`,
      name: getNextProfileDefaultName(profiles),
      color: '#0051ff',
      layers: [JSON.parse(JSON.stringify(INITIAL_LAYER_1))],
    };
    const next = [...profiles, nextProf];
    pushState(next);
    selectProfileInApp(next.length - 1, nextProf.layers.length);
    setDeletingProfileId(null);
  };

  const handleUpdateProfileName = (profileIndex: number, newName: string) => {
    const next = profiles.map((profile, idx) =>
      idx === profileIndex ? { ...profile, name: newName } : profile
    );
    setProfiles(next);
  };

  const handleConfirmDeleteProfile = (idx: number) => {
    if (profiles.length <= 1) {
      const resetProf: ProfileData = {
        id: `prof-${Date.now()}`,
        name: 'Default Profile',
        color: '#0051ff',
        layers: [JSON.parse(JSON.stringify(INITIAL_LAYER_1))],
      };
      pushState([resetProf]);
      selectProfileInApp(0, resetProf.layers.length);
      setDeletingProfileId(null);
      return;
    }
    const next = profiles.filter((_, i) => i !== idx);
    if (referencesAtOrAfter(next, 'profile', idx) || referencesAtOrAfter(customItemsByTab, 'profile', idx)) {
      const conflicts = findReferenceConflicts(profiles, customItemsByTab, 'profile', idx);
      setReferenceConflictModal({
        open: true,
        kind: 'profile',
        targetIndex: idx,
        targetName: profiles[idx]?.name || `Profile ${idx + 1}`,
        conflicts,
      });
      setDeletingProfileId(null);
      return;
    }
    pushState(next);
    lastSyncedConfigKeyRef.current = '';
    const nextIdx = activeProfileIndex > idx ? activeProfileIndex - 1 : Math.min(activeProfileIndex, next.length - 1);
    selectProfileInApp(nextIdx, (next[nextIdx] ?? next[0])?.layers.length ?? 1);
    setDeletingProfileId(null);
  };

  const handleCleanAndDeleteProfile = (idx: number) => {
    const targetName = profiles[idx]?.name || `Profile ${idx + 1}`;
    const { profiles: cleanedProfiles, customItemsByTab: cleanedCustom } = cleanReferenceConflicts(
      profiles,
      customItemsByTab,
      'profile',
      idx
    );
    if (cleanedCustom) {
      setCustomItemsByTab(cleanedCustom);
    }
    const next = (cleanedProfiles as ProfileData[]).filter((_, i) => i !== idx);
    pushState(next);
    lastSyncedConfigKeyRef.current = '';
    const nextIdx = activeProfileIndex > idx ? activeProfileIndex - 1 : Math.min(activeProfileIndex, next.length - 1);
    selectProfileInApp(nextIdx, (next[nextIdx] ?? next[0])?.layers.length ?? 1);
    setReferenceConflictModal(null);
    showToast(`Cleaned references and deleted ${targetName}`);
  };

  const handleImportProfile = async () => {
    if (!profileFileTools) {
      showToast('Profile import tools are unavailable');
      return;
    }

    try {
      const imported = await profileFileTools.pickFile();
      if (!imported) return;

      const merged = profileFileTools.merge(
        {
          profiles: profiles as unknown as Record<string, unknown>[],
          activeProfileIndex,
          customItems: customItemsByTab as unknown as Record<
            'Action' | 'Multi-A' | 'Smart-A',
            Record<string, unknown>[]
          >,
        },
        imported
      );
      pushState(
        (merged.profiles as unknown as ProfileData[]).map(normalizeProfileForEditor)
      );
      setCustomItemsByTab(
        normalizeCustomItemsForEditor(
          merged.customItems as unknown as CustomItemsByTab
        )
      );
      selectProfileInApp(
        merged.activeProfileIndex,
        ((merged.profiles as unknown as ProfileData[])[merged.activeProfileIndex]
          ?? (merged.profiles as unknown as ProfileData[])[0])?.layers.length ?? 1
      );
      setProfileMenuOpen(false);
      setDeletingProfileId(null);
      showToast(
        `Imported ${imported.profiles.length} profile${
          imported.profiles.length === 1 ? '' : 's'
        } into this browser`
      );
    } catch (error) {
      showToast(
        `Could not import profile: ${
          error instanceof Error ? error.message : 'invalid file'
        }`
      );
    }
  };

  const handleInstallPreset = (preset: PresetItem, autoSwitchOnFocus = false) => {
    if (isPresetInstalledInProfile(currentProfile, preset.id)) {
      showToast(`${preset.title} is already installed in this profile.`);
      return;
    }
    if (currentProfile.layers.length >= MAX_LAYER_COUNT) {
      showToast(`A profile can have up to ${MAX_LAYER_COUNT} layers. Remove one first.`);
      return;
    }

    const clonedLayer: LayerKeymap = JSON.parse(
      JSON.stringify({
        ...preset.layerKeymap,
        presetId: preset.id,
      })
    );
    const nextLayerIndex = currentProfile.layers.length;
    const nextProfiles = profiles.map((profile, index) => {
      if (index !== activeProfileIndex) return profile;
      return { ...profile, layers: [...profile.layers, clonedLayer] };
    });
    const mergePresetItems = (existing: BasicTileItem[], incoming: BasicTileItem[]) => [
      ...existing.filter((item) => !incoming.some((nextItem) => nextItem.id === item.id)),
      ...incoming,
    ];

    setCustomItemsByTab((current) => ({
      Action: mergePresetItems(current.Action, preset.actionItems.Action),
      'Multi-A': mergePresetItems(current['Multi-A'], preset.actionItems['Multi-A']),
      'Smart-A': mergePresetItems(current['Smart-A'], preset.actionItems['Smart-A']),
    }));
    pushState(nextProfiles);
    void requestHardwareLayer(nextLayerIndex);
    if (autoSwitchOnFocus) {
      onPresetAutoSwitchRule?.(preset.id, preset.title, currentProfile.name, nextLayerIndex);
    }
    setPreviewPreset(null);
    setActiveNav('Keymap');
    const savedActionCount = preset.actionItems.Action.length + preset.actionItems['Multi-A'].length;
    showToast(
      `Installed ${preset.title} preset on Layer ${nextLayerIndex + 1}${
        savedActionCount ? ` and saved ${savedActionCount} actions` : ''
      }${autoSwitchOnFocus ? ' · Auto-switch rule added' : ''}`
    );
  };

  return {
    handleAddLayer,
    handleClearLayer,
    handleRemoveLayer,
    handleCleanAndDeleteLayer,
    handleDuplicateProfile,
    handleExportProfile,
    handleAddProfile,
    handleUpdateProfileName,
    handleConfirmDeleteProfile,
    handleCleanAndDeleteProfile,
    handleImportProfile,
    handleInstallPreset,
  };
}
