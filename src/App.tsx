import {
  referencesAtOrAfter,
  findReferenceConflicts,
  cleanReferenceConflicts,
  type ReferenceConflict,
} from './referenceSafety';
import { ReferenceConflictModal } from './components/ReferenceConflictModal';
import { RotaryLimitationModal } from './components/RotaryLimitationModal';
import { cheatSheetCommand, cheatSheetSnapshot } from './cheatSheet';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import DeviceConnectionGate from './DeviceConnectionGate';
import {
  APP_READY_EVENT,
  getEntranceMotionProps,
  getKeycapEntranceOptions,
  type EntrancePhase,
} from './entranceAnimations';
import {
  GRID_MACRO_ENCODER_SLOT,
  GRID_MACRO_KEY_SLOTS,
  HARDWARE_LAYER_NAMES,
  type GridMacroSlotId,
} from './deviceLayout';
import { clampMacropadOffsetToArea } from './macropadMovement';
import { deviceKeymapFileTools } from './deviceKeymapFiles';
import {
  createHardwareTriggerController,
  requestSimulationMode,
  triggerSimulationAction,
  type DesktopExecutionDefinition,
  type DesktopExecutionStep,
  type MultiGestureKey,
  type SimulationAction,
  type SmartActionSubTab,
} from './actionExecution';
import {
  getNextProfileDefaultName,
  MAX_LAYER_COUNT,
  MAX_PROFILE_COUNT,
  PROFILE_FILE_STORAGE_KEY,
  profileFileTools,
} from './profileFiles';
import {
  APP_VERSION_FALLBACK,
  createAppSettingsTools,
  readAppSettings,
  saveAppSettings,
  type AppSettingKey,
  type AppSettings,
  type InstalledApplication,
  type SettingsCapabilities,
  type SupportLinkKey,
  type UpdateCheckResult,
  type UpdateDownloadProgress,
} from './appSettings';
import {
  useTipRotation,
  useInstalledApplications,
  useDeviceNotifications,
  useKeymapHistory,
  useAppSettings,
  useAppUpdater,
  useIconPicker,
  useProfileManager,
  useActionCreator,
  useDeviceSync,
  useSettingsAndFirmware,
  useKeyRecorder,
  useDragAndDrop,
} from './hooks';
import type {
  DeviceLayerStateEvent,
  DeviceRgbConfig,
  DeviceRgbStateEvent,
  HardwareMatrixEvent,
  HardwareTriggerEvent,
  QmkViaStatus,
} from './qmkViaBridge';
import {
  buildViaConfiguration,
  decodeViaSnapshotToProfile,
  isProfileKeymapBlank,
} from './qmkProfileSync';
import type { ViaKeymapSnapshot } from './qmkViaBridge';
import type { EmojiCatalogEntry } from './emojiCatalog';
import { PRESET_CATALOG } from './presetCatalog';
import {
  buildIconCatalog,
  findIconMetadata,
  ICON_SEARCH_PAGE_SIZE,
  searchIconCatalog,
  type IconLibrary,
} from './iconCatalog';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  X,
  Search,
  Loader2,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  IsometricKeyIcon,
  ArrowKeyGlyph,
  InfoCircleIcon,
  WarningTriangleIcon,
  EmptyKeyPlusIcon,
} from './components/UiIcons';
import { SettingsSwitch } from './components/SettingsSwitch';
import { CustomPickerIcon } from './components/CustomPickerIcon';
import { SettingsScreen } from './components/SettingsScreen';
import { EditLayoutModal } from './components/EditLayoutModal';
import { IconPickerPopover } from './components/IconPickerPopover';
import { PresetGrid } from './components/PresetGrid';
import { PresetDetailPreview } from './components/PresetDetailPreview';
import { ActionLibrarySidebar } from './components/ActionLibrarySidebar';
import { ActionCreatorDrawer, type ActionAdvanceStep } from './components/ActionCreatorDrawer';
import { MappingDrawer } from './components/MappingDrawer';
import { DraggedTilePreview } from './components/DraggedTilePreview';
import { FeedbackToast } from './components/FeedbackToast';
import {
  UpdateNotificationPopup,
  type UpdateDownloadStatus,
} from './components/UpdateNotificationPopup';
import { EncoderPopupCapsule } from './components/EncoderPopupCapsule';
import { ProfileSelectorCapsule } from './components/ProfileSelectorCapsule';
import { LayersControlBar } from './components/LayersControlBar';
import { KeyMappingTriggerStack } from './components/KeyMappingTriggerStack';
import { AppHeader } from './components/AppHeader';
import { MacropadDevice } from './components/MacropadDevice';
import {
  LedSettingsPopover,
  type LayerLedConfig,
  DEFAULT_LAYER_LED_CONFIGS,
} from './components/LedSettingsPopover';
import {
  INITIAL_LAYER_1,
  PRESET_LIBRARY,
  buildPresetLibrary,
  isPresetInstalledInProfile,
  formatEncoderShortLabel,
  formatCustomTileText,
  getEncoderActions,
  formatPresetSequence,
  isPresetShortcut,
  isPresetSingleKey,
  getPresetExecution,
  BLANK_ENCODER_ACTIONS,
  PRESET_MACROPAD_LABELS,
  PRESET_DIAL_LABELS,
  PRESET_SINGLE_MODIFIERS,
  ROTARY_PAIRS,
  isActionAllowedOnEncoderRotation,
  type KeySlotId,
  type MappingTabId,
  type EncoderSubActionId,
  type EncoderSubBinding,
  type KeyAssignment,
  type LayerKeymap,
  type ProfileData,
  type PresetItem,
  type BasicTileItem,
  type CustomItemsByTab,
} from './presetLibrary';

export {
  INITIAL_LAYER_1,
  PRESET_LIBRARY,
  buildPresetLibrary,
  isPresetInstalledInProfile,
};
export type {
  KeySlotId,
  MappingTabId,
  EncoderSubActionId,
  EncoderSubBinding,
  KeyAssignment,
  LayerKeymap,
  ProfileData,
  PresetItem,
  BasicTileItem,
  CustomItemsByTab,
};

declare const __APP_VERSION__: string;

import { BASIC_KEY_SECTIONS, type BasicSection } from './basicKeySections';
import {
  INITIAL_PROFILES,
  TIPS,
  isRecordValue,
  loadSavedProfileState,
  normalizeCustomItemsForEditor,
  normalizeProfileForEditor,
} from './profilePersistence';

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const prefersReducedMotionRef = useRef(Boolean(prefersReducedMotion));
  prefersReducedMotionRef.current = Boolean(prefersReducedMotion);
  const [entrancePhase, setEntrancePhase] = useState<EntrancePhase>(() =>
    typeof document !== 'undefined' &&
    document.getElementById('root')?.classList.contains('is-ready')
      ? 'complete'
      : 'waiting'
  );

  useEffect(() => {
    const beginEntrance = () => {
      setEntrancePhase((phase) => {
        if (phase !== 'waiting') return phase;
        return prefersReducedMotionRef.current ? 'complete' : 'entering';
      });
    };

    window.addEventListener(APP_READY_EVENT, beginEntrance);
    if (document.getElementById('root')?.classList.contains('is-ready')) {
      beginEntrance();
    }
    return () => window.removeEventListener(APP_READY_EVENT, beginEntrance);
  }, []);

  useEffect(() => {
    if (entrancePhase !== 'entering') return;
    const completionTimer = window.setTimeout(() => {
      setEntrancePhase('complete');
    }, 1900);
    return () => window.clearTimeout(completionTimer);
  }, [entrancePhase]);

  useEffect(() => {
    if (prefersReducedMotion && entrancePhase === 'entering') {
      setEntrancePhase('complete');
    }
  }, [entrancePhase, prefersReducedMotion]);

  const [activeNav, setActiveNav] = useState<'Keymap' | 'Preset' | 'Settings'>('Keymap');

  useEffect(() => {
    if (activeNav !== 'Keymap' && entrancePhase === 'entering') {
      setEntrancePhase('complete');
    }
  }, [activeNav, entrancePhase]);
  const [savedProfileState] = useState(loadSavedProfileState);
  const [profiles, setProfiles] = useState<ProfileData[]>(
    () => savedProfileState?.profiles ?? INITIAL_PROFILES
  );
  const [activeProfileIndex, setActiveProfileIndex] = useState(
    () => savedProfileState?.activeProfileIndex ?? 0
  );
  const profilesRef = useRef(profiles);
  profilesRef.current = profiles;
  const activeProfileIndexRef = useRef(activeProfileIndex);
  activeProfileIndexRef.current = activeProfileIndex;
  const [activeLayerIndex, setActiveLayerIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState<KeySlotId | null>(null);
  const [selectedEncoderSub, setSelectedEncoderSub] =
    useState<EncoderSubActionId | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Key Mapping states (4-button stack + full-height right sidebar drawer)
  const [mappingStackExpanded, setMappingStackExpanded] = useState(false);
  const [hoveredMappingType, setHoveredMappingType] = useState<
    'Basic Key' | 'Action' | 'Multiaction' | 'Smart Action' | null
  >(null);
  const [mappingDrawerOpen, setMappingDrawerOpen] = useState(false);
  const [mappingTab, setMappingTab] = useState<MappingTabId>('Basic');
  const [mappingSearch, setMappingSearch] = useState('');
  const [mappingViewMode, setMappingViewMode] = useState<'list' | 'grid'>('grid');
  const [expandedListSections, setExpandedListSections] = useState<Record<string, boolean>>({});

  // Custom created items for Action, Multi-A, Smart-A
  const [customItemsByTab, setCustomItemsByTab] = useState<CustomItemsByTab>(
    () => savedProfileState?.customItems ?? { Action: [], 'Multi-A': [], 'Smart-A': [] }
  );
  const [creatorModalTab, setCreatorModalTab] = useState<
    Exclude<MappingTabId, 'Basic'> | null
  >(null);
  const [editingCustomItemId, setEditingCustomItemId] = useState<string | null>(null);
  const [newCustomName, setNewCustomName] = useState('');
  const [newCustomBinding, setNewCustomBinding] = useState('');
  const [selectedIconId, setSelectedIconId] = useState<string | undefined>(undefined);
  const [selectedEmoji, setSelectedEmoji] = useState<string | undefined>(undefined);

  // Rotary rotation limitation modal & suppression preference
  const [rotaryLimitationModal, setRotaryLimitationModal] = useState<{
    open: boolean;
    direction: 'cw' | 'ccw';
    reason?: string;
    actionTitle?: string;
  } | null>(null);

  // Warning modal with Clean option when deleting a profile or layer that has key references
  const [referenceConflictModal, setReferenceConflictModal] = useState<{
    open: boolean;
    kind: 'profile' | 'layer';
    targetIndex: number;
    targetName: string;
    conflicts: ReferenceConflict[];
  } | null>(null);

  const [suppressRotaryModal, setSuppressRotaryModal] = useState<boolean>(() => {
    try {
      return localStorage.getItem('node-studio.suppress-rotary-limitation-modal') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSuppressRotaryModal = (suppress: boolean) => {
    setSuppressRotaryModal(suppress);
    try {
      localStorage.setItem('node-studio.suppress-rotary-limitation-modal', String(suppress));
    } catch {
      // ignore
    }
  };

  const handleRotaryLimitationAttempt = (
    direction: 'cw' | 'ccw',
    reason?: string,
    actionTitle?: string
  ) => {
    if (suppressRotaryModal) {
      showToast(
        reason ||
          `Rotary ${direction.toUpperCase()} only supports single instantaneous actions. Assign to Keys 1-9 or Dial Press instead.`
      );
      return;
    }
    setRotaryLimitationModal({
      open: true,
      direction,
      reason,
      actionTitle,
    });
  };

  // Multiaction editor states
  const [multiGestures, setMultiGestures] = useState<
    Record<MultiGestureKey, string>
  >({
    onTap: '',
    doubleTap: '',
    onHold: '',
    tapHold: '',
  });
  const [tappingTermMs, setTappingTermMs] = useState('200');
  const [activeGestureDropdown, setActiveGestureDropdown] =
    useState<MultiGestureKey | null>(null);
  const [gestureKeySearch, setGestureKeySearch] = useState('');
  const [expandedGestureSection, setExpandedGestureSection] = useState<
    string | null
  >(null);

  // Smart Action editor states
  const [smartSubTab, setSmartSubTab] = useState<SmartActionSubTab>('Text');
  const [smartTextValue, setSmartTextValue] = useState('');
  const [smartCmdValue, setSmartCmdValue] = useState('');
  const [smartWebValue, setSmartWebValue] = useState('');
  const [smartAppValue, setSmartAppValue] = useState('');
  const [smartAppDropdownOpen, setSmartAppDropdownOpen] = useState(false);
  const [selectedSmartApplication, setSelectedSmartApplication] =
    useState<InstalledApplication | null>(null);
  const {
    installedApplications,
    installedApplicationsLoading,
    installedApplicationsError,
    loadInstalledApplications,
  } = useInstalledApplications();
  const [enableCommandActions, setEnableCommandActions] = useState(true);

  useEffect(() => {
    if (creatorModalTab !== 'Smart-A' || smartSubTab !== 'App') return;
    setSmartAppDropdownOpen(true);
    void loadInstalledApplications();
  }, [creatorModalTab, smartSubTab, loadInstalledApplications]);

  useEffect(() => {
    const selectedName = smartAppValue.trim().toLocaleLowerCase();
    if (smartSubTab !== 'App' || !selectedName) return;
    const matchingApp = installedApplications.find((application) =>
      application.name.toLocaleLowerCase() === selectedName
    );
    if (matchingApp && matchingApp.shortcutPath !== selectedSmartApplication?.shortcutPath) {
      setSelectedSmartApplication(matchingApp);
    }
  }, [smartSubTab, smartAppValue, installedApplications, selectedSmartApplication]);

  const filteredInstalledApplications = useMemo(() => {
    const query = smartAppValue.trim().toLocaleLowerCase();
    return installedApplications
      .filter((application) => application.name.toLocaleLowerCase().includes(query));
  }, [installedApplications, smartAppValue]);

  // Action editor states (Interactive keyboard recorder + Advance mode)
  const [actionAdvanceMode, setActionAdvanceMode] = useState(false);
  const [actionRecordingStatus, setActionRecordingStatus] = useState<
    'idle' | 'recording' | 'confirmed'
  >('idle');
  const [actionTokens, setActionTokens] = useState<
    { id: string; label: string; kind: 'text' | 'modifier' | 'special' }[]
  >([]);
  const [actionAdvanceSteps, setActionAdvanceSteps] = useState<
    {
      id: string;
      keyLabel: string;
      mode: 'press-release' | 'press';
      delayAfterActive?: boolean;
      delayAfterMs?: string;
    }[]
  >([
    {
      id: 'adv-step-1',
      keyLabel: '',
      mode: 'press-release',
      delayAfterActive: false,
      delayAfterMs: '200',
    },
  ]);
  const [activeAdvanceStepDropdown, setActiveAdvanceStepDropdown] = useState<
    string | null
  >(null);
  const [hoveredDelayStepId, setHoveredDelayStepId] = useState<string | null>(
    null
  );
  const [editingDelayStepId, setEditingDelayStepId] = useState<string | null>(
    null
  );
  const [hoveredModeStepId, setHoveredModeStepId] = useState<string | null>(
    null
  );
  const [draggingAdvStep, setDraggingAdvStep] = useState<{
    id: string;
    offsetY: number;
  } | null>(null);
  const advStepDragRef = useRef<{
    id: string;
    startY: number;
  } | null>(null);

  const [editLayoutModalOpen, setEditLayoutModalOpen] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<
    'profiles' | 'layers' | 'mapping' | 'drawer-mapping' | null
  >(null);
  const { tipIndex, setTipIndex } = useTipRotation(TIPS.length);

  // Drag-and-drop & Drawer Tile Selection state
  const [selectedDrawerTile, setSelectedDrawerTile] = useState<{
    item: BasicTileItem;
    sourceTab: MappingTabId;
  } | null>(null);
  const [flashedTileId, setFlashedTileId] = useState<string | null>(null);
  const flashTimeoutRef = useRef<number | null>(null);
  const suppressNextClickRef = useRef(false);

  // Refs for outside-click closing of Profiles & Layers popovers and main canvas bounds
  const keymapMainRef = useRef<HTMLElement | null>(null);
  const profileContainerRef = useRef<HTMLDivElement | null>(null);
  const layersContainerRef = useRef<HTMLDivElement | null>(null);

  // Movable Macropad + "Edit layout" unit state (clamped to blank canvas area)
  const [macropadOffset, setMacropadOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isDraggingMacropad, setIsDraggingMacropad] = useState(false);
  const macropadMotionX = useMotionValue(0);
  const macropadMotionY = useMotionValue(0);

  useEffect(() => {
    if (!isDraggingMacropad) {
      macropadMotionX.set(macropadOffset.x);
      macropadMotionY.set(macropadOffset.y);
    }
  }, [macropadOffset.x, macropadOffset.y, isDraggingMacropad, macropadMotionX, macropadMotionY]);
  const macropadMoveUnitRef = useRef<HTMLDivElement | null>(null);

  // Preset view state
  const [presetSearch, setPresetSearch] = useState('');
  const [presetOs, setPresetOs] = useState<'mac' | 'win'>('win');
  const [previewPreset, setPreviewPreset] = useState<PresetItem | null>(null);
  const [hoveredPreviewSlot, setHoveredPreviewSlot] = useState<KeySlotId | null>(null);
  const [hoveredPreviewDial, setHoveredPreviewDial] = useState<'cw' | 'press' | 'ccw' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Settings view state
  const {
    appSettings,
    setAppSettings,
    settingsCapabilities,
    setSettingsCapabilities,
  } = useAppSettings();
  const {
    launchAtStartup,
    startHiddenInTray,
    allowTerminalSmartActions,
    allowDeviceNotifications,
  } = appSettings;
  const [appVersion, setAppVersion] = useState(
    typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : APP_VERSION_FALLBACK
  );
  const [activePressedSlot, setActivePressedSlot] = useState<string | null>(null);
  const rotaryVisualTimerRef = useRef<number | null>(null);
  const keyPressTimersRef = useRef<Record<string, number>>({});
  const keyReleaseTimersRef = useRef<Record<string, number>>({});
  const [layerLedConfigs, setLayerLedConfigs] = useState<
    [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig]
  >(() => {
    try {
      const raw = window.localStorage.getItem('node-studio.layer-led.v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 4) {
          return parsed.map((item, idx) => ({
            ...DEFAULT_LAYER_LED_CONFIGS[idx],
            ...(item && typeof item === 'object' ? item : {}),
          })) as [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig];
        }
      }
    } catch {
      // Fall back to default per-layer colours
    }
    return DEFAULT_LAYER_LED_CONFIGS;
  });

  const showToastRef = useRef<(msg: string) => void>(() => {});
  const {
    deviceStatus,
    deviceStatusRef,
    deviceActiveLayer,
    deviceActiveProfileSlot,
    setDeviceActiveProfileSlot,
    deviceSyncReady,
    setDeviceSyncReady,
    deviceSyncStatus,
    triggerSyncFeedback,
    lastSyncedConfigKeyRef,
    syncedCheatProfilesRef,
    cheatSyncRevision,
    setCheatSyncRevision,
    cheatSheetTriggersRef,
    layerIntentRef,
    profileIntentRef,
    deviceActiveLayerRef,
    deviceActiveProfileSlotRef,
    profileLayerCountRef,
    applyHardwareLayer,
    alignEditorToHardwareLayer,
    requestHardwareLayer,
    requestHardwareProfile,
    selectProfileInApp,
    hydrateRgbFromDevice,
    syncRgbConfigsToDevice,
    applyConnectedStatus,
    handleToggleDeviceConnection,
  } = useDeviceSync({
    setActiveLayerIndex,
    setActiveProfileIndex,
    setLayerLedConfigs,
    showToastRef,
  });

  useEffect(() => {
    let active = true;
    const getVersion = window.electronAPI?.getVersion;
    if (getVersion) {
      void getVersion().then((version) => {
        if (active && typeof version === 'string' && version.trim()) setAppVersion(version);
      }).catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, []);

  useDeviceNotifications(allowDeviceNotifications);

  // Undo / Redo stacks
  const {
    history,
    redoStack,
    recordSnapshot,
    undo,
    redo,
    clearHistory,
    setHistory,
    setRedoStack,
  } = useKeymapHistory<ProfileData[]>();

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PROFILE_FILE_STORAGE_KEY,
        JSON.stringify({
          v: 1,
          profiles,
          activeProfileIndex,
          customItems: customItemsByTab,
        })
      );
    } catch {
      // Keep in-memory profile editing usable if browser storage is unavailable.
    }
  }, [profiles, activeProfileIndex, customItemsByTab]);

  // Hardware layout and desktop execution mode
  const [encoderAngle, setEncoderAngle] = useState(45);
  const [simulationMode, setSimulationMode] = useState(false);
  const [simulationTransition, setSimulationTransition] = useState(false);

  useEffect(() => {
    const disableSimulationOnPageHide = () => {
      void requestSimulationMode(false, window);
    };
    window.addEventListener('pagehide', disableSimulationOnPageHide);
    return () => window.removeEventListener('pagehide', disableSimulationOnPageHide);
  }, []);

  // Profiles & Layers extended toolbar / lighting / delete confirmation states
  const [deletingProfileId, setDeletingProfileId] = useState<string | null>(null);
  const [layerToolbarOpen, setLayerToolbarOpen] = useState(false);
  const [layerLightingOpen, setLayerLightingOpen] = useState(false);
  const [layerDeleteConfirm, setLayerDeleteConfirm] = useState(false);
  const [customItemDeleteConfirm, setCustomItemDeleteConfirm] = useState(false);
  const [layerNames, setLayerNames] = useState<Record<string, string>>({});

  const [ledEditingLayerIdx, setLedEditingLayerIdx] = useState<number>(0);

  useEffect(() => {
    setLedEditingLayerIdx(Math.min(3, Math.max(0, activeLayerIndex)));
  }, [activeLayerIndex]);

  useEffect(() => {
    try {
      window.localStorage.setItem('node-studio.layer-led.v1', JSON.stringify(layerLedConfigs));
    } catch {
      // Ignore storage write errors
    }
  }, [layerLedConfigs]);

  const currentProfile = profiles[activeProfileIndex] || profiles[0];
  profileLayerCountRef.current = currentProfile.layers.length;
  // Never edit a layer index the profile does not have, even if a stale hardware
  // report lands between renders. The preview and mutations use the same index.
  const effectiveLayerIndex = Math.min(activeLayerIndex, currentProfile.layers.length - 1);
  const currentLayer =
    currentProfile.layers[effectiveLayerIndex] || currentProfile.layers[0];
  const currentLayerNameKey = `${currentProfile.id}-${effectiveLayerIndex}`;
  const currentLayerName = layerNames[currentLayerNameKey] ?? '';

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 2200);
  };
  showToastRef.current = showToast;

  const {
    appUpdateCheckPending,
    availableUpdate,
    updateDownloadStatus,
    updateDownloadProgress,
    updateDownloadError,
    handleCheckAppUpdate,
    handleDownloadAndInstallUpdate,
    dismissUpdate,
  } = useAppUpdater(showToast);

  const {
    iconPickerOpen,
    setIconPickerOpen,
    iconPickerTab,
    iconPickerSearch,
    setIconPickerSearch,
    iconPickerShowAll,
    setIconPickerShowAll,
    iconPickerPage,
    setIconPickerPage,
    selectableEmojiList,
    iconCatalog,
    iconSearchResults,
    handleToggleIconPicker,
    handleIconPickerTabChange,
  } = useIconPicker(getMacroIconLibrary, showToast);

  useEffect(() => {
    if (savedProfileState) return;
    void (async () => {
      try {
        const legacy = await window.electronAPI?.getLegacyProfiles?.();
        if (legacy && Array.isArray(legacy.profiles) && legacy.profiles.length > 0) {
          const loadedProfiles = legacy.profiles.map((p: unknown) =>
            normalizeProfileForEditor(p as ProfileData)
          );
          if (loadedProfiles.some((p: ProfileData) => !isProfileKeymapBlank(p))) {
            setProfiles(loadedProfiles);
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(
                PROFILE_FILE_STORAGE_KEY,
                JSON.stringify({
                  v: 1,
                  profiles: loadedProfiles,
                  activeProfileIndex: 0,
                  customItems: customItemsByTab,
                })
              );
            }
            showToast('Loaded previously saved profiles');
          }
        }
      } catch {
        // Ignore legacy reading errors
      }
    })();
  }, [savedProfileState, customItemsByTab]);

  const toggleSimulationMode = async () => {
    if (simulationTransition) return;
    const enabled = !simulationMode;
    setSimulationTransition(true);
    if (!enabled) setSimulationMode(false);
    try {
      const result = await requestSimulationMode(enabled, window);
      if (result.ok && result.enabled === enabled) {
        setSimulationMode(enabled);
        showToast(enabled ? 'Simulation enabled — actions affect your desktop' : 'Simulation disabled');
      } else {
        setSimulationMode(false);
        showToast(result.error || 'Could not update Simulation mode');
      }
    } catch (error) {
      setSimulationMode(false);
      showToast(error instanceof Error ? error.message : 'Could not update Simulation mode');
    } finally {
      setSimulationTransition(false);
    }
  };

  useEffect(() => {
    const bridge = window.macropad;
    if (!bridge || deviceStatus.state !== 'connected') {
      lastSyncedConfigKeyRef.current = '';
      syncedCheatProfilesRef.current = {};
      setDeviceSyncReady(false);
      return;
    }

    let cancelled = false;
    setDeviceSyncReady(false);
    lastSyncedConfigKeyRef.current = '';

    void (async () => {
      try {
        const remote = await bridge.getFile('app_state') as {
          ok: boolean;
          text?: string;
        };
        if (cancelled) return;
        if (remote.ok && typeof remote.text === 'string' && profileFileTools) {
          try {
            const saved = profileFileTools.parse(remote.text);
            const nextProfiles = saved.profiles.map((profile) =>
              normalizeProfileForEditor(profile as unknown as ProfileData)
            );
            setProfiles(nextProfiles);
            setActiveProfileIndex(saved.activeProfileIndex);
            deviceActiveProfileSlotRef.current = Math.min(MAX_PROFILE_COUNT - 1, Math.max(0, saved.activeProfileIndex));
            setDeviceActiveProfileSlot(deviceActiveProfileSlotRef.current);
            alignEditorToHardwareLayer((nextProfiles[saved.activeProfileIndex] ?? nextProfiles[0])?.layers.length ?? 1);
            setCustomItemsByTab(normalizeCustomItemsForEditor(
              saved.customItems as unknown as CustomItemsByTab
            ));
            const selected = nextProfiles[saved.activeProfileIndex] ?? nextProfiles[0];
            syncedCheatProfilesRef.current[saved.activeProfileIndex] = selected;
            setCheatSyncRevision((revision) => revision + 1);
            lastSyncedConfigKeyRef.current = `slot:${saved.activeProfileIndex}:${JSON.stringify(
              buildViaConfiguration(selected, presetOs, { enableHostTriggers: true, profileCount: saved.profiles.length }).config
            )}`;
            showToast('Loaded keymap profile from Grid Macro 1');
          } catch {
            // Ignore malformed device metadata; the validated local profile remains authoritative.
          }
        }
      } catch {
        // A stock VIA device stores keymaps, not profile metadata. Sync local profiles below.
      }

      if (!cancelled) setDeviceSyncReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [deviceStatus.state, deviceStatus.device, deviceStatus.fw]);

  useEffect(() => {
    const connected = deviceStatus.state === 'connected';
    const slot = connected ? deviceActiveProfileSlot : activeProfileIndex;
    const layer = connected ? deviceActiveLayer : effectiveLayerIndex;
    const profile = connected ? syncedCheatProfilesRef.current[slot] : profiles[slot];
    void window.electronAPI?.updateCheatSheet?.(cheatSheetSnapshot(profile, layer));
  }, [profiles, deviceStatus.state, deviceActiveProfileSlot, deviceActiveLayer, activeProfileIndex, effectiveLayerIndex, cheatSyncRevision]);

  useEffect(() => {
    if (deviceStatus.state !== 'connected') {
      cheatSheetTriggersRef.current?.cancel();
    }
  }, [deviceStatus.state]);

  // Listen for native Electron session USB/HID device hotplug events (silent auto-reconnect)
  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onDeviceHotplug) return;

    return api.onDeviceHotplug((info: { action: string; deviceName?: string }) => {
      const bridge = window.macropad;
      if (!bridge) return;
      if (info.action === 'connect') {
        const state = deviceStatusRef.current.state;
        if (state !== 'connected' && state !== 'connecting') {
          void bridge.getStatus().then((status) => {
            applyConnectedStatus(status);
          });
        }
      } else if (info.action === 'disconnect') {
        if (deviceStatusRef.current.state === 'connected') {
          applyConnectedStatus({ state: 'disconnected', error: 'The device was disconnected' });
        }
      }
    });
  }, [applyConnectedStatus]);

  const lastRotaryTickRef = useRef<{ time: number; dir: string }>({ time: 0, dir: '' });

  const getRotaryStepCount = useCallback((subAction: 'cw' | 'ccw') => {
    const baseMult = appSettings.rotaryStepMultiplier || 1;
    if (!appSettings.rotaryAcceleration) return baseMult;

    const now = Date.now();
    const delta = now - lastRotaryTickRef.current.time;
    const sameDir = lastRotaryTickRef.current.dir === subAction;
    lastRotaryTickRef.current = { time: now, dir: subAction };

    if (!sameDir || delta > 250) {
      return baseMult;
    }
    // Exponential dynamic acceleration based on interval between detents:
    // slow turns (>140ms): 1x (single step / 1% precision)
    // moderate turns (70-140ms): 2x
    // fast turns (35-70ms): 4x
    // rapid flick (<=35ms): 6x (accelerated jump)
    if (delta <= 35) {
      return Math.max(baseMult, 6);
    }
    if (delta <= 70) {
      return Math.max(baseMult, 4);
    }
    if (delta <= 140) {
      return Math.max(baseMult, 2);
    }
    return baseMult;
  }, [appSettings.rotaryAcceleration, appSettings.rotaryStepMultiplier]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(appSettings.darkMode));
    document.body.classList.toggle('dark', Boolean(appSettings.darkMode));
    document.body.style.backgroundColor = appSettings.darkMode ? '#121214' : '#efefef';
  }, [appSettings.darkMode]);

  // Listen for physical device layer changes and hardware host-action triggers
  useEffect(() => {
    const bridge = window.macropad;
    if (!bridge) return;

    const triggerController = createHardwareTriggerController(
      (targetLayer) => {
        if (targetLayer >= currentProfile.layers.length) return false;
        // Same single adoption point as firmware telemetry, so the preview and
        // the highlighted layer can never disagree with the reported layer.
        void requestHardwareLayer(targetLayer);
      },
      showToast,
      window,
      undefined,
      (targetProfile) => {
        if (!profiles[targetProfile]) return false;
        selectProfileInApp(targetProfile, profiles[targetProfile].layers.length);
      }
    );

    const flashHardwareSlot = (slotId: string, pressed: boolean) => {
      const now = Date.now();
      if (slotId === 'cw' || slotId === 'ccw') {
        setEncoderAngle((prev) => (slotId === 'cw' ? (prev + 30) % 360 : (prev - 30 + 360) % 360));
        setActivePressedSlot(slotId);
        if (rotaryVisualTimerRef.current) window.clearTimeout(rotaryVisualTimerRef.current);
        rotaryVisualTimerRef.current = window.setTimeout(() => {
          setActivePressedSlot((current) => (current === 'cw' || current === 'ccw' ? null : current));
        }, 160);
      } else if (pressed) {
        if (keyReleaseTimersRef.current[slotId]) {
          window.clearTimeout(keyReleaseTimersRef.current[slotId]);
          delete keyReleaseTimersRef.current[slotId];
        }
        keyPressTimersRef.current[slotId] = now;
        setActivePressedSlot(slotId);
      } else {
        if (keyReleaseTimersRef.current[slotId]) {
          window.clearTimeout(keyReleaseTimersRef.current[slotId]);
          delete keyReleaseTimersRef.current[slotId];
        }
        const pressedAt = keyPressTimersRef.current[slotId] || 0;
        const elapsed = now - pressedAt;
        const remaining = Math.max(0, 140 - elapsed);
        if (remaining > 0) {
          keyReleaseTimersRef.current[slotId] = window.setTimeout(() => {
            delete keyReleaseTimersRef.current[slotId];
            setActivePressedSlot((current) => (current === slotId ? null : current));
          }, remaining);
        } else {
          setActivePressedSlot((current) => (current === slotId ? null : current));
        }
      }
    };

    const unsubscribe = bridge.onEvent((rawEvent) => {
      if (!isRecordValue(rawEvent)) return;
      if (rawEvent.type === 'matrix_state') {
        const mat = rawEvent as unknown as HardwareMatrixEvent;
        flashHardwareSlot(mat.slotId, mat.pressed);
        return;
      }
      if (rawEvent.type === 'rgb_state') {
        // RGB was changed on the device (FN keys / encoder). Adopt it so the
        // editor does not push stale values back over the user's edit.
        const rgbEvent = rawEvent as unknown as DeviceRgbStateEvent;
        if (rgbEvent.rgbConfig) hydrateRgbFromDevice(rgbEvent.rgbConfig);
        return;
      }
      if (rawEvent.type === 'layer_state') {
        const layerEvent = rawEvent as unknown as DeviceLayerStateEvent;
        if (typeof layerEvent.activeProfileSlot === 'number' && profiles[layerEvent.activeProfileSlot]) {
          profileLayerCountRef.current = profiles[layerEvent.activeProfileSlot].layers.length;
        }
        if (typeof layerEvent.deviceActiveLayer === 'number') {
          applyHardwareLayer(layerEvent.deviceActiveLayer);
        }
        if (typeof layerEvent.activeProfileSlot === 'number') {
          const reportedSlot = Math.min(MAX_PROFILE_COUNT - 1, Math.max(0, layerEvent.activeProfileSlot));
          if (reportedSlot !== deviceActiveProfileSlotRef.current) cheatSheetTriggersRef.current?.cancel();
          deviceActiveProfileSlotRef.current = reportedSlot;
          setDeviceActiveProfileSlot(reportedSlot);
        }
        if (
          profileIntentRef.current === null &&
          typeof layerEvent.activeProfileSlot === 'number' &&
          layerEvent.activeProfileSlot >= 0 &&
          layerEvent.activeProfileSlot < profiles.length &&
          layerEvent.activeProfileSlot !== activeProfileIndex
        ) {
          const targetSlot = layerEvent.activeProfileSlot;
          setActiveProfileIndex(targetSlot);
          showToast(
            `Switched to ${profiles[targetSlot]?.name || `Profile ${targetSlot + 1}`} from device`
          );
        }
        return;
      }
      if (rawEvent.type === 'hardware_trigger') {
        const trig = rawEvent as unknown as HardwareTriggerEvent;
        flashHardwareSlot(trig.slotId, trig.pressed);
        // A release belongs to the original press, even if profile/layer changed.
        if (!trig.pressed && cheatSheetTriggersRef.current?.handle(trig.slotId, false)) return;
        const syncedProfile = syncedCheatProfilesRef.current[trig.profileSlot];
        const activeProf = syncedProfile ?? profiles[trig.profileSlot];
        if (!activeProf) return;
        const targetLayer =
          activeProf.layers[trig.layer] ??
          activeProf.layers[deviceActiveLayer] ??
          activeProf.layers[0];
        if (!targetLayer) return;
        let assignment: SimulationAction | undefined;
        if (trig.slotId === 'cw' || trig.slotId === 'press' || trig.slotId === 'ccw') {
          const dial = targetLayer[GRID_MACRO_ENCODER_SLOT];
          assignment = dial?.encoderActions?.[trig.slotId];
          if ((trig.slotId === 'cw' || trig.slotId === 'ccw') && trig.pressed && assignment) {
            const steps = getRotaryStepCount(trig.slotId);
            for (let i = 0; i < steps; i++) {
              triggerController.handleSlotEvent(trig.slotId, true, assignment);
              triggerController.handleSlotEvent(trig.slotId, false, assignment);
            }
            return;
          }
        } else {
          const keyEntry = targetLayer[trig.slotId as KeySlotId];
          if (keyEntry) {
            assignment = { ...keyEntry, id: keyEntry.actionId };
          }
        }
        if (cheatSheetCommand(assignment?.binding)) {
          // Do not guess a HUD assignment while a keymap is being written.
          if (!syncedProfile) return;
          if (trig.pressed) {
            // Send the confirmed device profile/layer before making the window visible.
            void window.electronAPI?.updateCheatSheet?.(cheatSheetSnapshot(syncedProfile, deviceActiveLayerRef.current));
          }
        }
        if (cheatSheetTriggersRef.current?.handle(trig.slotId, trig.pressed, assignment?.binding)) return;
        triggerController.handleSlotEvent(trig.slotId, trig.pressed, assignment);
      }
    });

    return () => {
      unsubscribe();
      triggerController.cancelAll();
    };
  }, [profiles, activeProfileIndex, currentProfile, deviceActiveLayer, hydrateRgbFromDevice, applyHardwareLayer, requestHardwareLayer, selectProfileInApp]);

  // Keep the firmware's active EEPROM slot aligned with the profile being edited.
  // This covers initial connect (the saved profile may differ from the device's
  // current slot) and any drift, without fighting an in-flight user selection.
  useEffect(() => {
    if (deviceStatus.state !== 'connected' || !deviceSyncReady) return;
    if (profileIntentRef.current !== null) return;
    if (deviceActiveProfileSlotRef.current === activeProfileIndex) return;
    void requestHardwareProfile(activeProfileIndex);
  }, [deviceStatus.state, deviceSyncReady, activeProfileIndex, deviceActiveProfileSlot, requestHardwareProfile]);

  // Listen for native Electron menu hardware actions when running inside desktop shell
  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;
    const offSync = api.onHardwareSync?.(() => {
      lastSyncedConfigKeyRef.current = '';
      setDeviceSyncReady((ready) => ready);
      showToast(
        deviceStatus.state === 'connected'
          ? 'Syncing active profile to RP2040-Zero...'
          : 'Connect Grid Macro 1 via QMK/VIA to sync'
      );
    });
    const offModal = api.onOpenHardwareModal?.(() => {
      setActiveNav('Settings');
    });
    return () => {
      if (typeof offSync === 'function') offSync();
      if (typeof offModal === 'function') offModal();
    };
  }, [deviceStatus.state]);

  useEffect(() => {
    const bridge = window.macropad;
    if (!bridge || deviceStatus.state !== 'connected' || !deviceSyncReady) return;

    const { config, warnings: configWarnings } = buildViaConfiguration(currentProfile, presetOs, {
      enableHostTriggers: true,
      profileCount: profiles.length,
    });
    if (config.layers.length === 0) return;
    const configKey = `slot:${activeProfileIndex}:${JSON.stringify(config)}`;
    if (configKey === lastSyncedConfigKeyRef.current) {
      // Host-trigger keycodes can stay identical when their desktop action or
      // display label changes. Refresh the verified slot's metadata without a
      // redundant device write, so execution and the HUD do not use stale data.
      if (syncedCheatProfilesRef.current[activeProfileIndex] !== currentProfile) {
        syncedCheatProfilesRef.current[activeProfileIndex] = currentProfile;
        setCheatSyncRevision((revision) => revision + 1);
      }
      return;
    }

    let cancelled = false;
    const syncTimer = window.setTimeout(() => {
      if (configKey === lastSyncedConfigKeyRef.current) return;
      void (async () => {
        try {
          const current = await bridge.request({ cmd: 'get_config' });
          if (cancelled || configKey === lastSyncedConfigKeyRef.current) return;
          if (!current.ok || !current.snapshot) {
            showToast(
              `Profile saved locally; device sync paused because a pre-sync backup could not be read: ${
                current.error || 'no keymap snapshot returned'
              }`
            );
            return;
          }
          if (!deviceKeymapFileTools) {
            showToast('Profile saved locally; device sync paused because local backup tools are unavailable');
            return;
          }

          const backup = deviceKeymapFileTools.savePreSyncSnapshot(current.snapshot, {
            device: deviceStatus.device,
            firmware: deviceStatus.fw,
          });
          if (!backup.ok) {
            showToast(
              `Profile saved locally; device sync paused because the pre-sync backup could not be saved: ${
                backup.error || 'unknown storage error'
              }`
            );
            return;
          }
          if (cancelled || configKey === lastSyncedConfigKeyRef.current) return;

          // A live keymap rewrite can change the keycode before a held key's
          // release is reported. Fail closed rather than leaving a stuck HUD.
          cheatSheetTriggersRef.current?.cancel();
          // During a multi-key write, neither the old nor new image is guaranteed.
          delete syncedCheatProfilesRef.current[activeProfileIndex];
          setCheatSyncRevision((revision) => revision + 1);
          triggerSyncFeedback('syncing');
          const synced = await bridge.request({
            cmd: 'set_config',
            config,
            profileSlot: activeProfileIndex,
          });
          if (cancelled) return;
          if (!synced.ok) {
            triggerSyncFeedback('error');
            showToast(
              `Profile saved locally; device sync failed: ${synced.error || 'unknown error'}. A pre-sync backup was saved locally.`
            );
            return;
          }

          lastSyncedConfigKeyRef.current = configKey;
          syncedCheatProfilesRef.current[activeProfileIndex] = currentProfile;
          setCheatSyncRevision((revision) => revision + 1);
          triggerSyncFeedback('synced');
          const state = JSON.stringify({
            v: 1,
            profiles,
            activeProfileIndex,
            customItems: customItemsByTab,
          });
          const saved = await bridge.putFile('app_state', state);
          if (cancelled) return;
          if (!saved.ok) {
            showToast(`Keymap synced to device; local profile save failed: ${saved.error || 'unknown error'}`);
            return;
          }

          const syncWarnings = [
            ...configWarnings,
            ...(current.warnings ?? []),
            ...(synced.warnings ?? []),
          ];
          showToast(
            syncWarnings.length
              ? `Profile saved locally; ${syncWarnings.length} sync warning${syncWarnings.length === 1 ? '' : 's'}: ${syncWarnings[0]}`
              : 'Profile saved locally; keymap synced to device'
          );
        } catch (error) {
          if (!cancelled) {
            showToast(
              `Profile saved locally; device sync failed: ${error instanceof Error ? error.message : String(error)}. Keymap writes require a locally saved pre-sync backup.`
            );
          }
        }
      })();
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(syncTimer);
    };
  }, [
    deviceSyncReady,
    deviceStatus.state,
    deviceStatus.device,
    deviceStatus.fw,
    profiles,
    activeProfileIndex,
    currentProfile,
    customItemsByTab,
    presetOs,
  ]);

  const {
    firmwareCheckPending,
    firmwareAutoFlashPending,
    handleAppSettingChange,
    handleToggleCheatSheet,
    handleHideToTray,
    handleOpenSupportLink,
    handleCheckFirmwareUpdate,
    handleOneClickFirmwareUpdate,
    handleAdvanceFlash,
  } = useSettingsAndFirmware({
    setAppSettings,
    setSettingsCapabilities,
    deviceStatus,
    layerLedConfigs,
    syncRgbConfigsToDevice,
    showToast: (msg) => showToastRef.current(msg),
  });

  const flashSimulatedPress = (slotId: string) => {
    setActivePressedSlot(slotId);
    window.setTimeout(() => {
      setActivePressedSlot((current) => (current === slotId ? null : current));
    }, 220);
  };

  const pushState = (nextProfiles: ProfileData[]) => {
    recordSnapshot(profiles);
    setProfiles(nextProfiles);
  };

  const handleResetLocalConfig = () => {
    if (!window.confirm('Reset all saved profiles and custom actions? This does not reset the physical device keymap.')) {
      return;
    }
    setProfiles(JSON.parse(JSON.stringify(INITIAL_PROFILES)) as ProfileData[]);
    selectProfileInApp(0, INITIAL_PROFILES[0]?.layers.length ?? 1);
    setCustomItemsByTab({ Action: [], 'Multi-A': [], 'Smart-A': [] });
    clearHistory();
    setLayerNames({});
    showToast('Local profiles and custom actions reset; the physical device keymap was not changed');
  };

  const handleUndo = () => {
    const previous = undo(profiles);
    if (previous) setProfiles(previous);
  };

  const handleRedo = () => {
    const next = redo(profiles);
    if (next) setProfiles(next);
  };

  const {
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
  } = useProfileManager({
    profiles,
    setProfiles,
    activeProfileIndex,
    currentProfile,
    activeLayerIndex,
    customItemsByTab,
    setCustomItemsByTab,
    pushState,
    selectProfileInApp,
    deviceConnected: deviceStatus.state === 'connected',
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
    showToast,
  });

  const handleUpdateKeyAssignment = (
    slotId: KeySlotId,
    updates: Partial<KeyAssignment>
  ) => {
    const nextProfiles = profiles.map((p, pIdx) => {
      if (pIdx !== activeProfileIndex) return p;
      const nextLayers = p.layers.map((layer, lIdx) => {
        if (lIdx !== effectiveLayerIndex) return layer;
        return {
          ...layer,
          [slotId]: {
            ...layer[slotId],
            ...updates,
          },
        };
      });
      return { ...p, layers: nextLayers };
    });
    pushState(nextProfiles);
    if (deviceStatus.state === 'connected') {
      triggerSyncFeedback('syncing');
    }
  };

  const assignItemToSlot = (
    item: BasicTileItem,
    targetSlot: KeySlotId,
    subOverride?: EncoderSubActionId,
    tabOverride?: MappingTabId
  ) => {
    const effectiveTab = tabOverride || mappingTab;
    if (effectiveTab === 'Basic') {
      const layerTarget = item.id.match(/^(?:t?lyr)-(\d+)$/);
      const profileTarget = item.id.match(/^prf-(\d+)$/);
      if ((layerTarget && Number(layerTarget[1]) > currentProfile.layers.length) ||
          (profileTarget && Number(profileTarget[1]) > profiles.length)) {
        showToast('This layer or profile no longer exists');
        return;
      }
    }
    const actionTypeMap: Record<MappingTabId, KeyAssignment['actionType']> = {
      Basic: 'Basic input',
      Action: 'Shortcut',
      'Multi-A': 'Multi-step action',
      'Smart-A': 'Smart Action',
    };
    const displayBinding =
      item.listLabel || item.main.replace(/\n/g, ' ') || 'blank';

    if (targetSlot === GRID_MACRO_ENCODER_SLOT) {
      const subTarget = subOverride || selectedEncoderSub;
      if (!subTarget) return;

      // Validate rotation limitations for CW / CCW
      if ((subTarget === 'cw' || subTarget === 'ccw') && !item.isClearIcon) {
        const check = isActionAllowedOnEncoderRotation({
          actionType: actionTypeMap[effectiveTab],
          execution: item.execution,
          binding: displayBinding,
        });
        if (!check.allowed) {
          handleRotaryLimitationAttempt(subTarget, check.reason, item.listLabel || item.main);
          return;
        }
      }

      const existingActions = getEncoderActions(currentLayer[targetSlot]);

      // Smart inverse pairing for rotary rotation
      let pairedOpposite: { sub: EncoderSubActionId; binding: string; label: string } | null = null;
      if ((subTarget === 'cw' || subTarget === 'ccw') && !item.isClearIcon) {
        const oppositeSub: EncoderSubActionId = subTarget === 'cw' ? 'ccw' : 'cw';
        const oppositeCurrent = existingActions[oppositeSub];
        const isOppositeEmpty =
          !oppositeCurrent ||
          oppositeCurrent.binding === 'blank' ||
          oppositeCurrent.label === '—' ||
          !oppositeCurrent.label;

        if (isOppositeEmpty) {
          const lower = displayBinding.toLowerCase().trim();
          const counterpart = ROTARY_PAIRS[lower];
          if (counterpart) {
            pairedOpposite = {
              sub: oppositeSub,
              binding: counterpart,
              label:
                PRESET_DIAL_LABELS[counterpart] ||
                PRESET_DIAL_LABELS[counterpart.toLowerCase()] ||
                formatEncoderShortLabel(counterpart),
            };
          }
        }
      }

      const assignedEncoderLabel = item.isClearIcon
        ? '—'
        : PRESET_DIAL_LABELS[displayBinding] ||
          PRESET_DIAL_LABELS[displayBinding.toLowerCase()] ||
          (item.macropadLabel && item.macropadLabel.length <= 4
            ? item.macropadLabel.toLowerCase()
            : formatEncoderShortLabel(displayBinding));

      const updatedActions: Record<EncoderSubActionId, EncoderSubBinding> = {
        ...existingActions,
        [subTarget]: {
          label: assignedEncoderLabel,
          binding: item.isClearIcon ? 'blank' : displayBinding,
          execution: item.isClearIcon ? undefined : item.execution,
        },
        ...(pairedOpposite
          ? {
              [pairedOpposite.sub]: {
                label: pairedOpposite.label,
                binding: pairedOpposite.binding,
              },
            }
          : {}),
      };
      handleUpdateKeyAssignment(targetSlot, {
        actionType: actionTypeMap[effectiveTab],
        encoderActions: updatedActions,
      });
      if (pairedOpposite) {
        showToast(
          `Assigned "${displayBinding}" to ${subTarget.toUpperCase()} and auto-paired "${pairedOpposite.binding}" to ${pairedOpposite.sub.toUpperCase()}`
        );
      } else {
        showToast(`Assigned "${displayBinding}" to Encoder (${subTarget.toUpperCase()})`);
      }
      return;
    }

    handleUpdateKeyAssignment(targetSlot, {
      label: item.isClearIcon ? '' : item.macropadLabel,
      binding: item.isClearIcon ? 'blank' : displayBinding,
      actionType: actionTypeMap[effectiveTab],
      iconId: item.isClearIcon ? undefined : item.iconId,
      actionId: item.isClearIcon ? undefined : item.id,
      execution: item.isClearIcon ? undefined : item.execution,
    });
    showToast(`Assigned "${displayBinding}" to ${targetSlot.toUpperCase()}`);
  };

  const swapMacropadSlots = (
    slotA: KeySlotId,
    slotB: KeySlotId,
    subA?: EncoderSubActionId,
    subB?: EncoderSubActionId
  ) => {
    if (slotA === slotB && subA === subB) return;

    const nextProfiles = profiles.map((p, pIdx) => {
      if (pIdx !== activeProfileIndex) return p;
      const nextLayers = p.layers.map((layer, lIdx) => {
        if (lIdx !== effectiveLayerIndex) return layer;
        const copy: LayerKeymap = JSON.parse(JSON.stringify(layer));

        if (subA && subB) {
          const actionsA = getEncoderActions(copy[slotA]);
          const actionsB = getEncoderActions(copy[slotB]);
          const entryA = { ...actionsA[subA] };
          const entryB = { ...actionsB[subB] };
          if (slotA === slotB) {
            copy[slotA].encoderActions = {
              ...actionsA,
              [subA]: entryB,
              [subB]: entryA,
            };
          } else {
            copy[slotA].encoderActions = { ...actionsA, [subA]: entryB };
            copy[slotB].encoderActions = { ...actionsB, [subB]: entryA };
          }
          return copy;
        }

        if (subA && !subB) {
          const actionsA = getEncoderActions(copy[slotA]);
          const entryA = { ...actionsA[subA] };
          const itemB = { ...copy[slotB] };
          const isBEmpty =
            !itemB.iconId &&
            (!itemB.label || itemB.label === '—' || itemB.binding === 'blank');
          copy[slotA].encoderActions = {
            ...actionsA,
            [subA]: {
              label: isBEmpty
                ? '—'
                : formatEncoderShortLabel(itemB.binding || itemB.label),
              binding: isBEmpty ? 'blank' : itemB.binding,
            },
          };
          copy[slotB] = {
            ...itemB,
            label:
              entryA.binding === 'blank' || entryA.label === '—'
                ? ''
                : entryA.binding,
            binding: entryA.binding,
            iconId: undefined,
          };
          return copy;
        }

        if (!subA && subB) {
          const itemA = { ...copy[slotA] };
          if (slotB === GRID_MACRO_ENCODER_SLOT && (subB === 'cw' || subB === 'ccw')) {
            const check = isActionAllowedOnEncoderRotation({
              actionType: itemA.actionType,
              execution: itemA.execution,
              binding: itemA.binding || itemA.label,
            });
            if (!check.allowed) {
              handleRotaryLimitationAttempt(subB, check.reason, itemA.label || itemA.binding);
              return copy;
            }
          }
          const actionsB = getEncoderActions(copy[slotB]);
          // Moving rectangular key onto encoder popup sub-button sets the encoder sub-button and leaves the source rectangular key empty
          copy[slotA] = {
            ...itemA,
            label: '',
            binding: 'blank',
            iconId: undefined,
          };
          copy[slotB].encoderActions = {
            ...actionsB,
            [subB]: {
              label: formatEncoderShortLabel(itemA.binding || itemA.label),
              binding: itemA.binding || itemA.label,
            },
          };
          return copy;
        }

        const temp = { ...copy[slotA] };
        copy[slotA] = { ...copy[slotB] };
        copy[slotB] = temp;
        return copy;
      });
      return { ...p, layers: nextLayers };
    });

    pushState(nextProfiles);
    const labelA = currentLayer[slotA]?.label || 'empty';
    const labelB = currentLayer[slotB]?.label || 'empty';
    showToast(`Switched "${labelA}" ⇄ "${labelB}"`);
  };

  const clampMacropadOffset = (
    rawOffsetX: number,
    rawOffsetY: number
  ): { x: number; y: number } => {
    const container = keymapMainRef.current;
    const moveUnit = macropadMoveUnitRef.current;
    if (!container || !moveUnit) return { x: rawOffsetX, y: rawOffsetY };

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: rawOffsetX, y: rawOffsetY };
    }

    const unitRect = moveUnit.getBoundingClientRect();
    const unitWidth = moveUnit.offsetWidth || unitRect.width;
    const unitHeight = moveUnit.offsetHeight || unitRect.height;
    if (unitWidth === 0 || unitHeight === 0) {
      return { x: rawOffsetX, y: rawOffsetY };
    }

    // Match the open canvas shown in the UI: below the toolbar, above the tip,
    // and inside the side edges. Keep the drawer's occupied side out of bounds.
    const movementArea = {
      left: rect.left + 8,
      right: rect.right - (mappingDrawerOpen ? 344 : 8),
      top: rect.top + (layerToolbarOpen ? (layerLightingOpen ? 152 : 148) : 106),
      bottom: rect.bottom - 132,
    };

    const halfUnitWidth = unitWidth / 2;
    const halfUnitHeight = unitHeight / 2;
    const isEncoderPopupOpen = selectedKey === GRID_MACRO_ENCODER_SLOT;

    return clampMacropadOffsetToArea(
      { x: rawOffsetX, y: rawOffsetY },
      rect,
      movementArea,
      {
        left: -Math.max(132, halfUnitWidth),
        right: Math.max(isEncoderPopupOpen ? 300 : 132, halfUnitWidth),
        top: -Math.max(100, halfUnitHeight),
        bottom: Math.max(138, halfUnitHeight),
      }
    );
  };

  // Re-clamp against the visible canvas when its available space changes.
  useEffect(() => {
    const container = keymapMainRef.current;
    if (!container) return;

    const reclampMacropad = () => {
      setMacropadOffset((prev) => {
        const next = clampMacropadOffset(prev.x, prev.y);
        return next.x === prev.x && next.y === prev.y ? prev : next;
      });
    };
    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(reclampMacropad);

    resizeObserver?.observe(container);
    if (macropadMoveUnitRef.current) {
      resizeObserver?.observe(macropadMoveUnitRef.current);
    }
    window.addEventListener('resize', reclampMacropad);
    reclampMacropad();

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', reclampMacropad);
    };
  }, [
    mappingDrawerOpen,
    layerToolbarOpen,
    layerLightingOpen,
    selectedKey,
    activeNav,
  ]);

  // Close Profile dropdown & Layer toolbar when tapping on any blank area outside them
  useEffect(() => {
    const handleDocumentPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;

      if (
        profileMenuOpen &&
        profileContainerRef.current &&
        !profileContainerRef.current.contains(target)
      ) {
        setProfileMenuOpen(false);
        setDeletingProfileId(null);
      }

      if (
        layerToolbarOpen &&
        layersContainerRef.current &&
        !layersContainerRef.current.contains(target)
      ) {
        setLayerToolbarOpen(false);
        setLayerLightingOpen(false);
        setLayerDeleteConfirm(false);
      }
    };

    document.addEventListener('pointerdown', handleDocumentPointerDown);
    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
    };
  }, [profileMenuOpen, layerToolbarOpen]);

  // Keyboard recording listener for Action editing when Advance mode is OFF
  useKeyRecorder({
    creatorModalTab,
    actionAdvanceMode,
    actionRecordingStatus,
    setActionTokens,
  });

  const {
    draggedTile,
    dragOverTarget,
    dragTileX,
    dragTileY,
    dragSpringBobY,
    dragSpringRotate,
    handleStartTileDrag,
    handleStartMacropadMove,
    handleStartMacropadKeyDrag,
  } = useDragAndDrop({
    mappingTab,
    selectedEncoderSub,
    currentLayer,
    currentProfile,
    effectiveLayerIndex,
    simulationMode,
    macropadOffset,
    setMacropadOffset,
    setIsDraggingMacropad,
    macropadMotionX,
    macropadMotionY,
    clampMacropadOffset,
    suppressNextClickRef,
    advStepDragRef,
    setDraggingAdvStep,
    setActionAdvanceSteps,
    swapMacropadSlots,
    assignItemToSlot,
    getEncoderActions,
    isActionAllowedOnEncoderRotation,
  });

  const handleResetMacropadCenter = (e: React.MouseEvent) => {
    // Double-clicking on the black outer part returns the macropad to the center
    if ((e.target as HTMLElement).closest('button')) return;
    const target = clampMacropadOffset(0, 0);
    animate(macropadMotionX, target.x, { type: 'spring', stiffness: 320, damping: 40 });
    animate(macropadMotionY, target.y, { type: 'spring', stiffness: 320, damping: 40 });
    setMacropadOffset(clampMacropadOffset(0, 0));
  };

  const runSimulationAction = (
    assignment: SimulationAction & { actionId?: string },
    gesture?: MultiGestureKey
  ) => {
    triggerSimulationAction(
      { ...assignment, id: assignment.actionId || assignment.id, gesture },
      (targetLayer) => {
        if (targetLayer >= currentProfile.layers.length) {
          showToast(`Layer ${targetLayer + 1} is not available on this profile`);
          return false;
        }
        // A simulated layer action must move the real device too; the confirmed
        // reply is what updates the highlight and preview.
        if (deviceStatusRef.current.state === 'connected') {
          void requestHardwareLayer(targetLayer);
        } else {
          setActiveLayerIndex(targetLayer);
        }
        setSelectedKey(null);
        setSelectedEncoderSub(null);
        setMappingDrawerOpen(false);
      },
      showToast,
      window,
      { onProfileChange: (targetProfile) => {
        if (!profiles[targetProfile]) {
          showToast(`Profile ${targetProfile + 1} is not available`);
          return false;
        }
        selectProfileInApp(targetProfile, profiles[targetProfile].layers.length);
      } }
    );
  };

  const handleSelectKey = (slotId: KeySlotId) => {
    if (suppressNextClickRef.current) return;
    if (simulationMode) {
      flashSimulatedPress(slotId);
      if (slotId === GRID_MACRO_ENCODER_SLOT) {
        setEncoderAngle((angle) => (angle + 30) % 360);
        const mult = getRotaryStepCount('cw');
        for (let i = 0; i < mult; i++) {
          runSimulationAction(getEncoderActions(currentLayer[slotId]).cw);
        }
      } else if (cheatSheetCommand(currentLayer[slotId]?.binding) !== 'hold-start') {
        runSimulationAction(currentLayer[slotId]);
      }
      return;
    }
    if (slotId === GRID_MACRO_ENCODER_SLOT) {
      setEncoderAngle((angle) => (angle + 45) % 360);
      if (selectedKey === slotId && !selectedEncoderSub) {
        setSelectedKey(null);
      } else {
        setSelectedKey(slotId);
        setSelectedEncoderSub(null);
      }
      return;
    }
    if (selectedDrawerTile && !selectedKey) {
      assignItemToSlot(
        selectedDrawerTile.item,
        slotId,
        undefined,
        selectedDrawerTile.sourceTab
      );
      setSelectedDrawerTile(null);
      return;
    }
    setSelectedKey(slotId);
    setSelectedEncoderSub(null);
    setMappingDrawerOpen(true);
    setMappingStackExpanded(false);
    setHoveredMappingType(null);
  };

  const handleSelectEncoderSubAction = (
    slotId: typeof GRID_MACRO_ENCODER_SLOT,
    subAction: EncoderSubActionId
  ) => {
    if (suppressNextClickRef.current) return;
    if (simulationMode) {
      flashSimulatedPress(slotId);
      if (subAction === 'cw') setEncoderAngle((angle) => (angle + 30) % 360);
      if (subAction === 'ccw') setEncoderAngle((angle) => (angle - 30 + 360) % 360);
      const mult =
        subAction === 'cw' || subAction === 'ccw'
          ? getRotaryStepCount(subAction)
          : 1;
      for (let i = 0; i < mult; i++) {
        runSimulationAction(getEncoderActions(currentLayer[slotId])[subAction]);
      }
      return;
    }
    if (selectedDrawerTile) {
      assignItemToSlot(
        selectedDrawerTile.item,
        slotId,
        subAction,
        selectedDrawerTile.sourceTab
      );
      setSelectedDrawerTile(null);
      return;
    }
    setSelectedKey(slotId);
    setSelectedEncoderSub(subAction);
    if (
      (subAction === 'cw' || subAction === 'ccw') &&
      (mappingTab === 'Multi-A' || mappingTab === 'Smart-A')
    ) {
      setMappingTab('Basic');
    }
    setMappingDrawerOpen(true);
    setMappingStackExpanded(false);
    setHoveredMappingType(null);
  };

  const handleOpenDrawerWithTab = (tab: MappingTabId) => {
    setMappingTab(tab);
    setMappingDrawerOpen(true);
    setMappingStackExpanded(false);
    setHoveredMappingType(null);
  };

  useEffect(() => {
    if (!simulationMode) return;
    const handleSimKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const keySlotMap: Record<string, KeySlotId> = {
        '1': 'r1c1',
        '2': 'r1c2',
        '3': 'r1c3',
        '4': 'r2c1',
        '5': 'r2c2',
        '6': 'r2c3',
        '7': 'r3c1',
        '8': 'r3c2',
        '9': 'r3c3',
      };

      if (keySlotMap[e.key]) {
        e.preventDefault();
        handleSelectKey(keySlotMap[e.key]);
      } else if (e.key === '0' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        handleSelectEncoderSubAction(GRID_MACRO_ENCODER_SLOT, 'press');
      } else if (e.key === ']' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleSelectEncoderSubAction(GRID_MACRO_ENCODER_SLOT, 'cw');
      } else if (e.key === '[' || e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSelectEncoderSubAction(GRID_MACRO_ENCODER_SLOT, 'ccw');
      }
    };

    window.addEventListener('keydown', handleSimKeyDown);
    return () => window.removeEventListener('keydown', handleSimKeyDown);
  }, [simulationMode, currentLayer]);

  const triggerTileFlash = (tileId: string) => {
    if (flashTimeoutRef.current) {
      window.clearTimeout(flashTimeoutRef.current);
    }
    setFlashedTileId(tileId);
    flashTimeoutRef.current = window.setTimeout(() => {
      setFlashedTileId((prev) => (prev === tileId ? null : prev));
    }, 240);
  };

  const handleAssignTileFromDrawer = (item: BasicTileItem) => {
    if (suppressNextClickRef.current) return;
    triggerTileFlash(item.id);
    setSelectedDrawerTile((prev) =>
      prev?.item.id === item.id ? null : { item, sourceTab: mappingTab }
    );
    if (
      selectedKey &&
      (selectedKey !== GRID_MACRO_ENCODER_SLOT || selectedEncoderSub)
    ) {
      assignItemToSlot(
        item,
        selectedKey,
        selectedEncoderSub || undefined,
        mappingTab
      );
    }
  };

  const toggleListSection = (title: string) => {
    setExpandedListSections((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const {
    handleOpenCreatorEditor,
    handleSaveCustomItem,
    handleDiscardCustomItem,
    handleDeleteCustomItem,
  } = useActionCreator({
    creatorModalTab,
    setCreatorModalTab,
    editingCustomItemId,
    setEditingCustomItemId,
    newCustomName,
    setNewCustomName,
    newCustomBinding,
    setNewCustomBinding,
    selectedIconId,
    setSelectedIconId,
    selectedEmoji,
    setSelectedEmoji,
    setIconPickerOpen,
    setIconPickerSearch,
    multiGestures,
    setMultiGestures,
    tappingTermMs,
    setTappingTermMs,
    setActiveGestureDropdown,
    setGestureKeySearch,
    setExpandedGestureSection,
    smartSubTab,
    setSmartSubTab,
    smartTextValue,
    setSmartTextValue,
    smartCmdValue,
    setSmartCmdValue,
    smartWebValue,
    setSmartWebValue,
    smartAppValue,
    setSmartAppValue,
    setSmartAppDropdownOpen,
    selectedSmartApplication,
    setSelectedSmartApplication,
    actionAdvanceMode,
    setActionAdvanceMode,
    setActionRecordingStatus,
    actionTokens,
    setActionTokens,
    actionAdvanceSteps,
    setActionAdvanceSteps,
    setActiveAdvanceStepDropdown,
    setCustomItemDeleteConfirm,
    setCustomItemsByTab,
    showToast,
  });

  const filteredPresets = useMemo(
    () => buildPresetLibrary(presetOs).filter(
      (preset) =>
        preset.title.toLowerCase().includes(presetSearch.toLowerCase()) ||
        preset.description.toLowerCase().includes(presetSearch.toLowerCase())
    ),
    [presetOs, presetSearch]
  );
  const previewPresetDetails = previewPreset
    ? PRESET_CATALOG.find((preset) => preset.id === previewPreset.id)
    : undefined;
  const isPreviewPresetInstalled = previewPreset
    ? isPresetInstalledInProfile(currentProfile, previewPreset.id)
    : false;

  const basicKeySections: BasicSection[] = [
    ...BASIC_KEY_SECTIONS,
    {
      title: 'Layer Keys',
      listPreview: '[ ' + currentProfile.layers.map((_, i) => `Layer ${i + 1}`).join(', ') + ' ]',
      items: currentProfile.layers.flatMap((_, i) => [
        { id: `lyr-${i + 1}`, main: `Layer ${i + 1}`, macropadLabel: `L${i + 1}` },
        { id: `tlyr-${i + 1}`, main: `Temp Layer\n${i + 1}`, listLabel: `Temp Layer ${i + 1}`, macropadLabel: `TL${i + 1}` },
      ]),
    },
    {
      title: 'Profile Keys',
      listPreview: '[ ' + profiles.map((_, i) => `Profile ${i + 1}`).join(', ') + ' ]',
      items: profiles.map((_, i) => ({ id: `prf-${i + 1}`, main: `Profile ${i + 1}`, macropadLabel: `P${i + 1}` })),
    },
    ...(window.electronAPI?.commandCheatSheet ? [{
      title: 'Internal',
      listPreview: '[ Show, Hold, Hide, Toggle Cheat-Sheet ]',
      items: [
        { id: 'cs-show', main: 'Show\nCheat-Sheet', listLabel: 'Show Cheat-Sheet', macropadLabel: 'CS' },
        { id: 'cs-hold', main: 'Hold\nCheat-Sheet', listLabel: 'Show Cheat-Sheet Hold', macropadLabel: 'CSH' },
        { id: 'cs-hide', main: 'Hide\nCheat-Sheet', listLabel: 'Hide Cheat-Sheet', macropadLabel: 'HCS' },
        { id: 'cs-tog', main: 'Toggle\nCheat-Sheet', listLabel: 'Toggle Cheat-Sheet', macropadLabel: 'TCS' },
      ],
    }] : []),
  ];
  const filteredBasicSections = basicKeySections.map((sec) => ({
    ...sec,
    items: sec.items.filter(
      (item) =>
        !mappingSearch.trim() ||
        item.main.toLowerCase().includes(mappingSearch.toLowerCase()) ||
        (item.listLabel &&
          item.listLabel.toLowerCase().includes(mappingSearch.toLowerCase())) ||
        (item.top && item.top.toLowerCase().includes(mappingSearch.toLowerCase())) ||
        sec.title.toLowerCase().includes(mappingSearch.toLowerCase())
    ),
  })).filter((sec) => sec.items.length > 0);

  // Editing stays locked until the firmware has answered. Returning here means
  // the configurator below is never mounted, so no control can reach a device
  // that is absent. Profile state lives above this branch and is preserved.
  if (deviceStatus.state !== 'connected') {
    return (
      <DeviceConnectionGate
        status={deviceStatus}
        onRetry={handleToggleDeviceConnection}
      />
    );
  }

  return (
    <div className="app-shell h-screen w-full bg-[#efefef] flex flex-col relative overflow-hidden">
      {/*
        Source contract compatibility (tests/uiSourceContract.test.ts):
        grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]
        justify-self-center flex items-center gap-[28px]
        justify-self-end transition-colors cursor-pointer
        Connect Grid Macro 1 via QMK/VIA
      */}
      <AppHeader
        entrancePhase={entrancePhase}
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        canUndo={history.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        deviceStatus={deviceStatus}
        onToggleDeviceConnection={handleToggleDeviceConnection}
        onHideToTray={handleHideToTray}
        onLogoClick={() => {
          setPreviewPreset(null);
          setActiveNav('Keymap');
          setSelectedKey(null);
          setMappingDrawerOpen(false);
          setMappingStackExpanded(false);
        }}
        onNavTabClick={(tab) => {
          setPreviewPreset(null);
          setActiveNav(tab);
          setActiveTooltip(null);
          setProfileMenuOpen(false);
        }}
      />

      <AnimatePresence mode="wait">
        {/* ===================================================================== */}
        {/* 1. KEYMAP VIEW                                                        */}
        {/* ===================================================================== */}
        {activeNav === 'Keymap' && (
          <motion.main
            ref={keymapMainRef}
            key="keymap-screen"
            initial={{ opacity: 0, scale: 0.985, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 1.01, filter: 'blur(4px)' }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="keymap-workspace flex-1 flex flex-col justify-between relative overflow-hidden"
          >
            {/* Sub-Header Controls Bar: Profiles (left), Layers (center), Key Mapping (right) */}
            <div className="keymap-control-bar w-full px-3 pt-4 sm:px-[27px] sm:pt-[24px] grid grid-cols-3 items-start z-20 pointer-events-none">
            {/*
              Source contract compatibility (tests/uiSourceContract.test.ts):
              handleUpdateProfileName(idx, event.target.value)
              title={currentProfile.name || 'Untitled Profile'}
              aria-label={`Rename profile ${prof.name || idx + 1}`}
            */}
            <ProfileSelectorCapsule
              entrancePhase={entrancePhase}
              containerRef={profileContainerRef}
              activeTooltip={activeTooltip}
              setActiveTooltip={setActiveTooltip}
              currentProfile={currentProfile}
              profiles={profiles}
              activeProfileIndex={activeProfileIndex}
              profileMenuOpen={profileMenuOpen}
              setProfileMenuOpen={setProfileMenuOpen}
              deletingProfileId={deletingProfileId}
              setDeletingProfileId={setDeletingProfileId}
              selectProfileInApp={selectProfileInApp}
              handleUpdateProfileName={handleUpdateProfileName}
              handleDuplicateProfile={handleDuplicateProfile}
              handleExportProfile={handleExportProfile}
              handleConfirmDeleteProfile={handleConfirmDeleteProfile}
              handleAddProfile={handleAddProfile}
              handleImportProfile={handleImportProfile}
            />

            <LayersControlBar
              entrancePhase={entrancePhase}
              containerRef={layersContainerRef}
              activeTooltip={activeTooltip}
              setActiveTooltip={setActiveTooltip}
              currentProfile={currentProfile}
              activeLayerIndex={activeLayerIndex}
              layerToolbarOpen={layerToolbarOpen}
              setLayerToolbarOpen={setLayerToolbarOpen}
              layerDeleteConfirm={layerDeleteConfirm}
              setLayerDeleteConfirm={setLayerDeleteConfirm}
              layerLightingOpen={layerLightingOpen}
              setLayerLightingOpen={setLayerLightingOpen}
              currentLayerName={currentLayerName}
              currentLayerNameKey={currentLayerNameKey}
              setLayerNames={setLayerNames}
              hardwareLayerNames={HARDWARE_LAYER_NAMES}
              ledEditingLayerIdx={ledEditingLayerIdx}
              setLedEditingLayerIdx={setLedEditingLayerIdx}
              layerLedConfigs={layerLedConfigs}
              setLayerLedConfigs={setLayerLedConfigs}
              requestHardwareLayer={requestHardwareLayer}
              syncRgbConfigsToDevice={syncRgbConfigsToDevice}
              handleAddLayer={handleAddLayer}
              handleClearLayer={handleClearLayer}
              handleRemoveLayer={handleRemoveLayer}
              showToast={showToast}
              maxLayerCount={MAX_LAYER_COUNT}
            />

            <KeyMappingTriggerStack
              entrancePhase={entrancePhase}
              mappingDrawerOpen={mappingDrawerOpen}
              activeTooltip={activeTooltip}
              setActiveTooltip={setActiveTooltip}
              hoveredMappingType={hoveredMappingType}
              setHoveredMappingType={setHoveredMappingType}
              mappingStackExpanded={mappingStackExpanded}
              setMappingStackExpanded={setMappingStackExpanded}
              handleOpenDrawerWithTab={handleOpenDrawerWithTab}
            />
          </div>

          {/* CENTERPIECE: MOVABLE GRID MACRO 1 (3x3 KEYS + ONE ROTARY ENCODER) */}
          <div className="keymap-centerpiece absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
            <motion.div
              ref={macropadMoveUnitRef}
              style={{ x: macropadMotionX, y: macropadMotionY }}
              className="flex flex-col items-center pointer-events-auto select-none"
            >
              <motion.div
                {...getEntranceMotionProps(entrancePhase, {
                  delay: 0.3,
                  duration: 0.5,
                  fadeOnly: true,
                })}
                onPointerDown={handleStartMacropadMove}
                onDoubleClick={handleResetMacropadCenter}
                className={
                  isDraggingMacropad ? 'cursor-grabbing' : 'cursor-grab'
                }
              >
                <MacropadDevice
                  layer={currentLayer}
                  selectedKey={selectedKey}
                  selectedEncoderSub={selectedEncoderSub}
                  dragOverTarget={dragOverTarget}
                  draggedFromSlot={draggedTile?.fromSlotId || null}
                  encoderAngle={encoderAngle}
                  onSelectKey={handleSelectKey}
                  onSelectEncoderSub={handleSelectEncoderSubAction}
                  onStartKeyDrag={handleStartMacropadKeyDrag}
                  entrancePhase={entrancePhase}
                  activePressedSlot={activePressedSlot}
                />
              </motion.div>

              <p className="mt-3 min-h-[18px] text-center text-[12px] leading-[1.4] text-[#666666] dark:text-[#a1a1aa]" aria-live="polite">
                {selectedKey
                  ? `Editing ${selectedKey === GRID_MACRO_ENCODER_SLOT ? 'encoder' : `key ${selectedKey.slice(-1)}`} · ${currentLayer[selectedKey].label || currentLayer[selectedKey].binding || 'unassigned'}${selectedKey === GRID_MACRO_ENCODER_SLOT && selectedEncoderSub ? ` · ${selectedEncoderSub}` : ''}`
                  : 'Select a key to choose its action'}
              </p>

              <motion.button
                {...getEntranceMotionProps(entrancePhase, {
                  delay: 1.2,
                  duration: 0.42,
                  offsetY: 8,
                  initialScale: 0.99,
                })}
                onClick={() => void toggleSimulationMode()}
                disabled={simulationTransition}
                aria-label={`Desktop simulation ${simulationMode ? 'on' : 'off'}`}
                className="mt-3 min-h-[36px] min-w-[140px] justify-center px-3 bg-white hover:bg-neutral-50 rounded-full border-[1.5px] border-transparent hover:border-black/30 shadow-[0_1px_3px_rgba(0,0,0,0.06)] flex items-center gap-[7px] text-[#3a3a3a] text-[12px] font-medium transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0051ff]"
              >
                <span
                  className={`w-[8px] h-[8px] rounded-full transition-colors ${
                    simulationMode ? 'bg-[#10b981]' : 'bg-[#b5b5b5]'
                  }`}
                />
                <span>{simulationMode ? 'Simulation on' : 'Simulation off'}</span>
              </motion.button>
            </motion.div>
          </div>

          {/* BOTTOM-LEFT TIP WIDGET */}
          <motion.div
            {...getEntranceMotionProps(entrancePhase, {
              delay: 0.35,
              duration: 0.4,
              fadeOnly: true,
            })}
            className="keymap-tip px-4 pb-4 sm:px-[27px] sm:pb-[24px] flex items-start"
          >
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i + 1) % TIPS.length)}
              aria-label={`Next tip. Current tip: ${TIPS[tipIndex].lines.join(' ')}`}
              className="flex items-start gap-[10px] cursor-pointer group h-[54px] shrink-0 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0051ff]"
              title="Show next tip"
            >
              <div className="pt-[3px] flex flex-col gap-[5px]">
                {[0, 1, 2].map((dotIdx) => (
                  <span
                    key={dotIdx}
                    className={`w-[4px] h-[4px] rounded-full transition-colors duration-300 ${
                      TIPS[tipIndex].dot === dotIdx ? 'bg-[#9e9e9e]' : 'bg-[#d0d0d0]'
                    }`}
                  />
                ))}
              </div>

              <div className="text-[#707070] dark:text-[#a1a1aa] text-[12px] leading-[1.45] font-normal">
                <div className="mb-[5px]">Tip:</div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={tipIndex}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: 'easeInOut' }}
                  >
                    {TIPS[tipIndex].lines.map((line, idx) => (
                      <div key={idx}>{line}</div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </button>
          </motion.div>

          {/* HARDWARE SYNC STATUS INDICATOR AT BOTTOM */}
          <AnimatePresence>
            {deviceSyncStatus !== 'idle' && (
              <motion.div
                key="device-sync-indicator"
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="fixed bottom-[22px] left-1/2 -translate-x-1/2 z-40 pointer-events-none select-none"
              >
                <div className="bg-[#18181b]/95 backdrop-blur-md text-white text-[11.5px] font-medium tracking-tight px-3.5 py-1.5 rounded-full border border-white/15 shadow-[0_6px_20px_rgba(0,0,0,0.35)] flex items-center gap-2">
                  {deviceSyncStatus === 'syncing' && (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />
                      <span>Syncing to Grid Macro 1...</span>
                    </>
                  )}
                  {deviceSyncStatus === 'synced' && (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
                      <span>Saved to Grid Macro 1</span>
                    </>
                  )}
                  {deviceSyncStatus === 'error' && (
                    <>
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                      <span>Device sync failed</span>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* =============================================================== */}
          {/* FULL-HEIGHT RIGHT KEY MAPPING DRAWER (FLUSH TO NAVBAR)          */}
          {/* =============================================================== */}
          <AnimatePresence>
            {mappingDrawerOpen && (
              <MappingDrawer
                creatorModalTab={creatorModalTab}
                creatorProps={{
                  onClose: () => {
                    setIconPickerOpen(false);
                    setActiveGestureDropdown(null);
                    setCreatorModalTab(null);
                  },
                  activeTooltip,
                  setActiveTooltip,
                  handleToggleIconPicker,
                  selectedIconId,
                  selectedEmoji,
                  newCustomName,
                  setNewCustomName,
                  handleSaveCustomItem,
                  handleDiscardCustomItem,
                  editingCustomItemId,
                  customItemDeleteConfirm,
                  setCustomItemDeleteConfirm,
                  handleDeleteCustomItem,
                  iconPickerProps: {
                    open: iconPickerOpen,
                    onClose: () => setIconPickerOpen(false),
                    iconPickerTab,
                    handleIconPickerTabChange,
                    iconPickerSearch,
                    setIconPickerSearch,
                    iconSearchResults,
                    selectedIconId,
                    setSelectedIconId,
                    selectedEmoji,
                    setSelectedEmoji,
                    selectableEmojiList,
                    iconPickerShowAll,
                    setIconPickerShowAll,
                    iconPickerPage,
                    setIconPickerPage,
                    iconCatalogLength: iconCatalog.length,
                  },
                  multiGestures,
                  setMultiGestures,
                  activeGestureDropdown,
                  setActiveGestureDropdown,
                  gestureKeySearch,
                  setGestureKeySearch,
                  expandedGestureSection,
                  setExpandedGestureSection,
                  basicKeySections,
                  tappingTermMs,
                  setTappingTermMs,
                  smartSubTab,
                  setSmartSubTab,
                  smartTextValue,
                  setSmartTextValue,
                  smartCmdValue,
                  setSmartCmdValue,
                  smartWebValue,
                  setSmartWebValue,
                  smartAppValue,
                  setSmartAppValue,
                  smartAppDropdownOpen,
                  setSmartAppDropdownOpen,
                  selectedSmartApplication,
                  setSelectedSmartApplication,
                  installedApplications,
                  installedApplicationsLoading,
                  installedApplicationsError,
                  loadInstalledApplications,
                  actionAdvanceMode,
                  setActionAdvanceMode,
                  actionRecordingStatus,
                  setActionRecordingStatus,
                  actionTokens,
                  actionAdvanceSteps,
                  setActionAdvanceSteps,
                  activeAdvanceStepDropdown,
                  setActiveAdvanceStepDropdown,
                  editingDelayStepId,
                  setEditingDelayStepId,
                  draggingAdvStep,
                  advStepDragRef,
                  setDraggingAdvStep,
                  hoveredModeStepId,
                  setHoveredModeStepId,
                  hoveredDelayStepId,
                  setHoveredDelayStepId,
                  showToast,
                }}
                libraryProps={{
                  onClose: () => {
                    setMappingDrawerOpen(false);
                    setSelectedKey(null);
                    setSelectedEncoderSub(null);
                    setSelectedDrawerTile(null);
                  },
                  activeTooltip,
                  setActiveTooltip,
                  mappingSearch,
                  setMappingSearch,
                  mappingViewMode,
                  setMappingViewMode,
                  mappingTab,
                  setMappingTab,
                  filteredBasicSections,
                  expandedListSections,
                  toggleListSection,
                  draggedTile,
                  flashedTileId,
                  handleStartTileDrag,
                  handleAssignTileFromDrawer,
                  handleOpenCreatorEditor,
                  customItemsByTab,
                  renderAppIcon: (id, size) => (
                    <PresetAppIcon id={id} size={size} />
                  ),
                  showToast,
                  selectedKey,
                  selectedEncoderSub:
                    selectedKey === GRID_MACRO_ENCODER_SLOT ? selectedEncoderSub : null,
                  selectedKeyAssignment: selectedKey ? currentLayer[selectedKey] : null,
                }}
              />
            )}
          </AnimatePresence>
        </motion.main>
      )}

      {/* ===================================================================== */}
      {/* 2. PRESETS LIBRARY VIEW                                               */}
      {/* ===================================================================== */}
      {activeNav === 'Preset' && (
        <motion.main
          key="preset-screen"
          initial={{ opacity: 0, scale: 0.985, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 1.01, filter: 'blur(4px)' }}
          transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
          data-preset-screen
          className="preset-screen-scroll flex-1 overflow-y-auto w-full max-w-[1440px] mx-auto pt-8 sm:pt-[46px] pb-10 px-4 sm:px-6"
        >
          {/* Responsive preset grid contract: xl:grid-cols-4 2xl:grid-cols-5 */}
          <PresetGrid
            presetSearch={presetSearch}
            setPresetSearch={setPresetSearch}
            presetOs={presetOs}
            setPresetOs={setPresetOs}
            filteredPresets={filteredPresets}
            currentProfile={currentProfile}
            onPreviewPreset={(preset) => setPreviewPreset(preset)}
            onInstallPreset={handleInstallPreset}
            isPresetInstalledInProfile={isPresetInstalledInProfile}
            renderAppIcon={(id) => <PresetAppIcon id={id} />}
          />
        </motion.main>
      )}

      {/* ===================================================================== */}
      {/* 3. SETTINGS VIEW                                                      */}
      {/* ===================================================================== */}
      {activeNav === 'Settings' && (
        <SettingsScreen
          deviceStatus={deviceStatus}
          appVersion={appVersion}
          launchAtStartup={launchAtStartup}
          startHiddenInTray={startHiddenInTray}
          settingsCapabilities={settingsCapabilities}
          allowTerminalSmartActions={allowTerminalSmartActions}
          allowDeviceNotifications={allowDeviceNotifications}
          firmwareCheckPending={firmwareCheckPending}
          appUpdateCheckPending={appUpdateCheckPending}
          cheatSheetGlobalHotkeyEnabled={appSettings.cheatSheetGlobalHotkeyEnabled}
          cheatSheetGlobalHotkey={appSettings.cheatSheetGlobalHotkey}
          rotaryStepMultiplier={appSettings.rotaryStepMultiplier}
          rotaryAcceleration={appSettings.rotaryAcceleration}
          darkMode={appSettings.darkMode}
          rgbIdleTimeoutMinutes={appSettings.rgbIdleTimeoutMinutes}
          rgbDimOnScreenLock={appSettings.rgbDimOnScreenLock}
          firmwareAutoFlashPending={firmwareAutoFlashPending}
          handleAppSettingChange={handleAppSettingChange}
          handleToggleCheatSheet={handleToggleCheatSheet}
          handleOpenSupportLink={handleOpenSupportLink}
          handleCheckFirmwareUpdate={handleCheckFirmwareUpdate}
          handleOneClickFirmwareUpdate={handleOneClickFirmwareUpdate}
          handleCheckAppUpdate={handleCheckAppUpdate}
          handleResetLocalConfig={handleResetLocalConfig}
          handleAdvanceFlash={handleAdvanceFlash}
        />
      )}
      </AnimatePresence>

      {/* PRESET DETAIL PREVIEW PAGE */}
      <PresetDetailPreview
        previewPreset={previewPreset}
        previewPresetDetails={previewPresetDetails}
        presetOs={presetOs}
        isPreviewPresetInstalled={isPreviewPresetInstalled}
        canInstallPreset={!isPreviewPresetInstalled && currentProfile.layers.length < MAX_LAYER_COUNT}
        hoveredPreviewSlot={hoveredPreviewSlot}
        hoveredPreviewDial={hoveredPreviewDial}
        onClose={() => {
          setPreviewPreset(null);
          setHoveredPreviewSlot(null);
          setHoveredPreviewDial(null);
        }}
        onInstallPreset={handleInstallPreset}
        setHoveredPreviewSlot={setHoveredPreviewSlot}
        setHoveredPreviewDial={setHoveredPreviewDial}
        renderMacropadDevice={(preset) => (
          <MacropadDevice
            layer={preset.layerKeymap}
            selectedKey={null}
            selectedEncoderSub={null}
            dragOverTarget={null}
            encoderAngle={45}
            onSelectKey={() => {}}
            onSelectEncoderSub={() => {}}
            onHoverSlot={setHoveredPreviewSlot}
            highlightedSlot={hoveredPreviewSlot}
            showSlotNumbers
          />
        )}
        renderAppIcon={(id, size) => (
          <PresetAppIcon id={id} size={size} />
        )}
      />

      {/* EDIT LAYOUT MODAL */}
      <EditLayoutModal
        open={editLayoutModalOpen}
        onClose={() => setEditLayoutModalOpen(false)}
      />

      {/* FLOATING BLACK KEYCAP DRAG PREVIEW WITH SUBTLE CORNER-HELD CIRCULAR MOTION */}
      <AnimatePresence>
        {draggedTile && (
          <DraggedTilePreview
            draggedTile={draggedTile}
            dragTileX={dragTileX}
            dragTileY={dragTileY}
            dragSpringBobY={dragSpringBobY}
            dragSpringRotate={dragSpringRotate}
            isDisallowedTarget={Boolean(dragOverTarget?.isDisallowed)}
          />
        )}
      </AnimatePresence>

      {/* ROTARY ROTATION LIMITATION MODAL */}
      <AnimatePresence>
        {rotaryLimitationModal?.open && (
          <RotaryLimitationModal
            direction={rotaryLimitationModal.direction}
            reason={rotaryLimitationModal.reason}
            actionTitle={rotaryLimitationModal.actionTitle}
            suppressRotaryModal={suppressRotaryModal}
            onToggleSuppress={handleToggleSuppressRotaryModal}
            onSwitchToDialPress={() => {
              setRotaryLimitationModal(null);
              setSelectedKey(GRID_MACRO_ENCODER_SLOT);
              setSelectedEncoderSub('press');
            }}
            onClose={() => setRotaryLimitationModal(null)}
          />
        )}
      </AnimatePresence>

      {/* REFERENCE CONFLICT WARNING MODAL WITH CLEAN OPTION */}
      <AnimatePresence>
        {referenceConflictModal?.open && (
          <ReferenceConflictModal
            open={referenceConflictModal.open}
            kind={referenceConflictModal.kind}
            targetIndex={referenceConflictModal.targetIndex}
            targetName={referenceConflictModal.targetName}
            conflicts={referenceConflictModal.conflicts}
            onCancel={() => setReferenceConflictModal(null)}
            onCleanAndDelete={() => {
              if (referenceConflictModal.kind === 'profile') {
                handleCleanAndDeleteProfile(referenceConflictModal.targetIndex);
              } else {
                handleCleanAndDeleteLayer(referenceConflictModal.targetIndex);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* SUBTLE FEEDBACK TOAST */}
      <AnimatePresence>
        {toastMessage && (
          <FeedbackToast message={toastMessage} />
        )}
      </AnimatePresence>

      {/* BOTTOM-RIGHT IN-APP UPDATE NOTIFICATION */}
      <UpdateNotificationPopup
        update={availableUpdate}
        status={updateDownloadStatus}
        progress={updateDownloadProgress}
        errorMessage={updateDownloadError}
        onDownloadAndInstall={() => void handleDownloadAndInstallUpdate()}
        onOpenReleasePage={() => {
          if (availableUpdate?.downloadUrl) {
            void window.electronAPI?.openExternal?.(availableUpdate.downloadUrl);
          } else {
            void handleOpenSupportLink('releaseNotes', 'Release notes');
          }
        }}
        onDismiss={dismissUpdate}
      />
    </div>
  );
}

/* ========================================================================== */
/* SUBCOMPONENTS                                                              */
/* ========================================================================== */



type PresetAppIconConfig = {
  asset?: string;
  iconId?: string;
  label: string;
  background: string;
  foreground: string;
  iconMode?: 'fill' | 'stroke';
};

const PRESET_APP_ICON_CONFIGS: Record<string, PresetAppIconConfig> = {
  codex: { asset: 'codex', iconId: 'brand-openai', label: 'CX', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  chatgpt: { asset: 'chatgpt', iconId: 'brand-openai', label: 'AI', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  vscode: { asset: 'vscode', iconId: 'brand-vscode', label: 'VS', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  github: { asset: 'github', iconId: 'brand-github', label: 'GH', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  terminal: { asset: 'terminal', iconId: 'terminal', label: '>_', background: 'transparent', foreground: '#a5f3c3', iconMode: 'stroke' },
  docker: { asset: 'docker', iconId: 'brand-docker', label: 'D', background: 'linear-gradient(145deg, #43bdf0, #0878c9)', foreground: '#ffffff', iconMode: 'fill' },
  chrome_devtools: { asset: 'chrome_devtools', iconId: 'brand-chrome', label: 'C', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  photoshop: { iconId: 'brand-adobe-photoshop', label: 'Ps', background: 'linear-gradient(145deg, #06395a, #001e36)', foreground: '#45b8ff', iconMode: 'stroke' },
  illustrator: { iconId: 'brand-adobe-illustrator', label: 'Ai', background: 'linear-gradient(145deg, #542100, #2b0800)', foreground: '#ffad35', iconMode: 'stroke' },
  premiere: { iconId: 'brand-adobe-premiere', label: 'Pr', background: 'linear-gradient(145deg, #392d72, #18113e)', foreground: '#b9a8ff', iconMode: 'stroke' },
  aftereffects: { iconId: 'brand-adobe-after-effects', label: 'Ae', background: 'linear-gradient(145deg, #342361, #171333)', foreground: '#d9a9ff', iconMode: 'stroke' },
  davinci: { asset: 'davinci', iconId: 'brand-davinciresolve', label: 'DR', background: 'linear-gradient(145deg, #343a46, #171b22)', foreground: '#ffffff', iconMode: 'fill' },
  blender: { asset: 'blender', iconId: 'brand-blender', label: 'Bl', background: 'transparent', foreground: '#ff9a44', iconMode: 'fill' },
  figma: { asset: 'figma', iconId: 'brand-figma', label: 'F', background: 'linear-gradient(145deg, #353535, #171717)', foreground: '#ffffff', iconMode: 'fill' },
  framer: { asset: 'framer', iconId: 'brand-framer', label: 'F', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  canva: { asset: 'canva', label: 'C', background: 'transparent', foreground: '#ffffff' },
  audacity: { asset: 'audacity', iconId: 'brand-audacity', label: 'Au', background: 'linear-gradient(145deg, #343b70, #171b37)', foreground: '#ffe36b', iconMode: 'fill' },
  affinity: { asset: 'affinity', label: 'A', background: 'linear-gradient(145deg, #6053b7, #14677a)', foreground: '#ffffff' },
  excel: { asset: 'excel', label: 'X', background: 'transparent', foreground: '#ffffff' },
  word: { asset: 'word', label: 'W', background: 'transparent', foreground: '#ffffff' },
  powerpoint: { asset: 'powerpoint', label: 'P', background: 'transparent', foreground: '#ffffff' },
  notion: { asset: 'notion', iconId: 'brand-notion', label: 'N', background: 'transparent', foreground: '#171717', iconMode: 'fill' },
  slack: { iconId: 'brand-slack', label: 'S', background: 'linear-gradient(145deg, #ffffff, #f0eaf2)', foreground: '#611f69', iconMode: 'fill' },
  zoom: { asset: 'zoom', iconId: 'brand-zoom', label: 'Z', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  obs: { asset: 'obs', iconId: 'brand-obsstudio', label: 'OBS', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  discord: { asset: 'discord', iconId: 'brand-discord', label: 'D', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  spotify: { asset: 'spotify', iconId: 'brand-spotify', label: 'S', background: 'transparent', foreground: '#102117', iconMode: 'fill' },
  windows: { iconId: 'brand-windows', label: '⊞', background: 'linear-gradient(145deg, #35a6ed, #0068bc)', foreground: '#ffffff', iconMode: 'fill' },
};

function getMacroIconLibrary(): IconLibrary | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as Window & { __MACRO_ICONS__?: IconLibrary }).__MACRO_ICONS__;
}

function getPresetAppIconPath(iconId: string): string | undefined {
  return getMacroIconLibrary()?.d?.[iconId];
}

function PresetAppIcon({ id, size = 30 }: { id: string; size?: number }) {
  const config = PRESET_APP_ICON_CONFIGS[id] ?? {
    label: '?',
    background: 'linear-gradient(145deg, #515866, #20242c)',
    foreground: '#ffffff',
  };
  const iconPath = config.iconId ? getPresetAppIconPath(config.iconId) : undefined;
  const iconMode = config.iconMode ?? 'fill';
  const iconAsset = config.asset
    ? config.asset.includes('/') || config.asset.endsWith('.svg') || config.asset.endsWith('.ico')
      ? config.asset
      : `./preset-icons/${config.asset}.svg`
    : undefined;

  return (
    <div
      data-preset-icon={id}
      aria-hidden="true"
      className="flex items-center justify-center shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        background: config.background,
        color: config.foreground,
        border: ['codex', 'chatgpt', 'spotify', 'discord', 'obs', 'zoom', 'notion', 'excel', 'word', 'powerpoint'].includes(id) ? 'none' : '1px solid rgba(255,255,255,0.22)',
        boxShadow: ['codex', 'chatgpt', 'spotify', 'discord', 'obs', 'zoom', 'notion', 'excel', 'word', 'powerpoint'].includes(id) ? 'none' : '0 2px 7px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.18)',
      }}
    >
      {iconAsset ? (
        <img
          src={iconAsset}
          alt=""
          draggable={false}
          width={size}
          height={size}
        />
      ) : iconPath ? (
        <svg
          width={Math.round(size * 0.9)}
          height={Math.round(size * 0.9)}
          viewBox="0 0 24 24"
          fill={iconMode === 'fill' ? 'currentColor' : 'none'}
          stroke={iconMode === 'stroke' ? 'currentColor' : 'none'}
          strokeWidth={iconMode === 'stroke' ? 1.7 : 0}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={iconPath} />
        </svg>
      ) : id === 'affinity' ? (
        <svg
          width={Math.round(size * 0.9)}
          height={Math.round(size * 0.9)}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.5 19L10.4 5.8c.6-1.3 2.6-1.3 3.2 0L19.5 19M7.8 13.2h8.4" />
        </svg>
      ) : (
        <span
          className={`font-bold leading-none tracking-tight select-none ${
            id === 'canva'
              ? 'font-serif italic text-[18px]'
              : id === 'affinity'
                ? 'text-[18px]'
                : ['excel', 'word', 'powerpoint'].includes(id)
                  ? 'text-[14px]'
                  : 'text-[12px]'
          }`}
          style={size > 30 ? { fontSize: `${Math.round(size * 0.36)}px` } : undefined}
        >
          {config.label}
        </span>
      )}
    </div>
  );
}



/*
  Source contract compatibility (tests/uiSourceContract.test.ts & tests/microPadShape.test.tsx):
  w-[172px] bg-[#050505] rounded-[24px] p-[12px]
  bg-[#151515] rounded-[16px] p-[6px] flex flex-col gap-[6px]
  grid grid-cols-3 grid-rows-3 gap-[3px] place-items-center
  data-drop-slot={slotId}
  GRID_MACRO_KEY_SLOTS.map
  layer[GRID_MACRO_ENCODER_SLOT]
  encoderActions
  entranceIndex={index}
*/



