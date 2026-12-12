import type { Dispatch, SetStateAction } from 'react';
import type { InstalledApplication } from '../appSettings';
import type {
  DesktopExecutionDefinition,
  DesktopExecutionStep,
  MultiGestureKey,
  SmartActionSubTab,
} from '../actionExecution';
import type { ActionAdvanceStep } from '../components/ActionCreatorDrawer';
import type {
  BasicTileItem,
  CustomItemsByTab,
  MappingTabId,
} from '../presetLibrary';

export interface UseActionCreatorOptions {
  creatorModalTab: Exclude<MappingTabId, 'Basic'> | null;
  setCreatorModalTab: Dispatch<SetStateAction<Exclude<MappingTabId, 'Basic'> | null>>;
  editingCustomItemId: string | null;
  setEditingCustomItemId: Dispatch<SetStateAction<string | null>>;
  newCustomName: string;
  setNewCustomName: Dispatch<SetStateAction<string>>;
  newCustomBinding: string;
  setNewCustomBinding: Dispatch<SetStateAction<string>>;
  selectedIconId: string | undefined;
  setSelectedIconId: Dispatch<SetStateAction<string | undefined>>;
  selectedEmoji: string | undefined;
  setSelectedEmoji: Dispatch<SetStateAction<string | undefined>>;
  setIconPickerOpen: Dispatch<SetStateAction<boolean>>;
  setIconPickerSearch: Dispatch<SetStateAction<string>>;
  multiGestures: Record<MultiGestureKey, string>;
  setMultiGestures: Dispatch<SetStateAction<Record<MultiGestureKey, string>>>;
  tappingTermMs: string;
  setTappingTermMs: Dispatch<SetStateAction<string>>;
  setActiveGestureDropdown: Dispatch<SetStateAction<MultiGestureKey | null>>;
  setGestureKeySearch: Dispatch<SetStateAction<string>>;
  setExpandedGestureSection: Dispatch<SetStateAction<string | null>>;
  defaultTappingTermMs?: number;
  smartSubTab: SmartActionSubTab;
  setSmartSubTab: Dispatch<SetStateAction<SmartActionSubTab>>;
  smartTextValue: string;
  setSmartTextValue: Dispatch<SetStateAction<string>>;
  smartCmdValue: string;
  setSmartCmdValue: Dispatch<SetStateAction<string>>;
  smartWebValue: string;
  setSmartWebValue: Dispatch<SetStateAction<string>>;
  smartAppValue: string;
  setSmartAppValue: Dispatch<SetStateAction<string>>;
  setSmartAppDropdownOpen: Dispatch<SetStateAction<boolean>>;
  selectedSmartApplication: InstalledApplication | null;
  setSelectedSmartApplication: Dispatch<SetStateAction<InstalledApplication | null>>;
  actionAdvanceMode: boolean;
  setActionAdvanceMode: Dispatch<SetStateAction<boolean>>;
  setActionRecordingStatus: Dispatch<SetStateAction<'idle' | 'recording' | 'confirmed'>>;
  actionTokens: { id: string; label: string; kind: 'text' | 'modifier' | 'special' }[];
  setActionTokens: Dispatch<SetStateAction<{ id: string; label: string; kind: 'text' | 'modifier' | 'special' }[]>>;
  actionAdvanceSteps: ActionAdvanceStep[];
  setActionAdvanceSteps: Dispatch<SetStateAction<ActionAdvanceStep[]>>;
  setActiveAdvanceStepDropdown: Dispatch<SetStateAction<string | null>>;
  setCustomItemDeleteConfirm: Dispatch<SetStateAction<boolean>>;
  setCustomItemsByTab: Dispatch<SetStateAction<CustomItemsByTab>>;
  showToast: (message: string) => void;
}

/**
 * Encapsulates opening, saving, discarding, and deleting custom Actions, Multi-Actions, and Smart-Actions.
 */
export function useActionCreator({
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
  defaultTappingTermMs = 200,
  smartSubTab,
  setSmartSubTab,
  smartTextValue,
  setSmartTextValue,
  smartCmdValue,
  setSmartCmdValue,
  smartWebValue,
  setSmartWebValue,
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
}: UseActionCreatorOptions) {
  const handleOpenCreatorEditor = (
    tab: Exclude<MappingTabId, 'Basic'>,
    existingItem?: BasicTileItem
  ) => {
    setCreatorModalTab(tab);
    setIconPickerOpen(false);
    setIconPickerSearch('');
    setActiveGestureDropdown(null);
    setActiveAdvanceStepDropdown(null);
    setGestureKeySearch('');
    setExpandedGestureSection(null);
    setSmartAppDropdownOpen(false);
    setSelectedSmartApplication(null);
    setCustomItemDeleteConfirm(false);

    if (existingItem) {
      setEditingCustomItemId(existingItem.id);
      setNewCustomName(existingItem.main);
      setSelectedIconId(existingItem.iconId);
      setSelectedEmoji(existingItem.emoji);
      setNewCustomBinding(existingItem.listLabel || '');

      if (tab === 'Action') {
        const execution = existingItem.execution;
        const rawSeq = existingItem.listLabel || '';
        const match = rawSeq.match(/\((.+)\)$/);
        const displaySequence = match ? match[1] : '';
        if (
          execution?.kind === 'sequence' &&
          execution.steps.length > 0 &&
          execution.steps.every((step) => step.kind === 'key')
        ) {
          const sequenceSteps = execution.steps as Extract<DesktopExecutionStep, { kind: 'key' }>[];
          setActionAdvanceMode(true);
          setActionTokens([]);
          setActionRecordingStatus('idle');
          setActionAdvanceSteps(sequenceSteps.map((step, index) => ({
            id: `adv-edit-${index}-${Date.now()}`,
            keyLabel: step.key,
            mode: step.mode === 'press' ? 'press' : 'press-release',
            delayAfterActive: Number(step.delayAfterMs || 0) > 0,
            delayAfterMs: String(step.delayAfterMs ?? '200'),
          })));
        } else {
          const shortcut = execution?.kind === 'shortcut'
            ? execution.value
            : displaySequence;
          const parts = shortcut.split(' + ').map((part) => part.trim()).filter(Boolean);
          setActionAdvanceMode(false);
          setActionAdvanceSteps([{
            id: 'adv-edit-1',
            keyLabel: '',
            mode: 'press-release',
            delayAfterActive: false,
            delayAfterMs: '200',
          }]);
          setActionTokens(
            parts.map((lbl, idx) => ({
              id: `tok-init-${idx}`,
              label: lbl,
              kind: ['ctrl', 'control', 'win', 'windows', 'shift', 'alt', 'cmd', 'option'].includes(
                lbl.toLowerCase()
              )
                ? 'modifier'
                : 'text',
            }))
          );
          setActionRecordingStatus(parts.length > 0 ? 'confirmed' : 'idle');
        }
      } else if (tab === 'Multi-A') {
        const execution = existingItem.execution;
        const rawSummary = existingItem.listLabel || '';
        const gestureSummary = rawSummary.match(/\((.*)\)$/)?.[1] || '';
        const fromDisplay = (key: MultiGestureKey) => {
          const match = gestureSummary.match(new RegExp(`(?:^|,\\s*)${key}:\\s*([^,]*)`, 'i'));
          return match?.[1]?.trim() || '';
        };
        setMultiGestures(execution?.kind === 'multi'
          ? {
              onTap: execution.gestures.onTap || '',
              doubleTap: execution.gestures.doubleTap || '',
              onHold: execution.gestures.onHold || '',
              tapHold: execution.gestures.tapHold || '',
            }
          : {
              onTap: fromDisplay('onTap'),
              doubleTap: fromDisplay('doubleTap'),
              onHold: fromDisplay('onHold'),
              tapHold: fromDisplay('tapHold'),
            });
        setTappingTermMs(String(execution?.kind === 'multi' ? execution.tappingTermMs ?? 200 : 200));
      } else if (tab === 'Smart-A') {
        const execution = existingItem.execution;
        const displaySmart = (existingItem.listLabel || '').match(/\((Text|Cmd|Web|App):\s*([\s\S]*)\)$/i);
        const actionType = execution?.kind === 'smart'
          ? execution.actionType
          : displaySmart?.[1] as SmartActionSubTab | undefined;
        const value = execution?.kind === 'smart'
          ? execution.value
          : displaySmart?.[2]?.trim() || (execution?.kind === 'text' ? execution.value : '');
        const safeTab: SmartActionSubTab = actionType || 'Text';
        setSmartSubTab(safeTab);
        setSmartTextValue(safeTab === 'Text' ? value : '');
        setSmartCmdValue(safeTab === 'Cmd' ? value : '');
        setSmartWebValue(safeTab === 'Web' ? value : '');
        setSmartAppValue(safeTab === 'App' ? value : '');
        if (safeTab === 'App' && execution?.kind === 'smart' && execution.applicationShortcutPath) {
          setSelectedSmartApplication({
            name: value,
            shortcutPath: execution.applicationShortcutPath,
          });
        }
      }
    } else {
      setEditingCustomItemId(null);
      setSelectedIconId(undefined);
      setSelectedEmoji(undefined);
      if (tab === 'Multi-A') {
        setNewCustomName('My Multiaction');
        setMultiGestures({
          onTap: '',
          doubleTap: '',
          onHold: '',
          tapHold: '',
        });
        setTappingTermMs(String(defaultTappingTermMs));
      } else if (tab === 'Smart-A') {
        setNewCustomName('My Smart action');
        setSmartSubTab('Text');
        setSmartTextValue('');
        setSmartCmdValue('');
        setSmartWebValue('');
        setSmartAppValue('');
      } else {
        setNewCustomName('My Action');
        setNewCustomBinding('');
        setActionAdvanceMode(false);
        setActionRecordingStatus('idle');
        setActionTokens([]);
        setActionAdvanceSteps([
          {
            id: 'adv-step-1',
            keyLabel: '',
            mode: 'press-release',
            delayAfterActive: false,
            delayAfterMs: '200',
          },
        ]);
      }
    }
  };

  const handleSaveCustomItem = () => {
    if (!creatorModalTab) return;
    if (creatorModalTab === 'Action') {
      const hasAssignedKeys = actionAdvanceMode
        ? actionAdvanceSteps.some((s) => !!s.keyLabel.trim())
        : actionTokens.length > 0;
      if (!hasAssignedKeys) return;
    } else if (creatorModalTab === 'Multi-A') {
      const hasGesture = Object.values(multiGestures).some((v) => !!v.trim());
      if (!hasGesture) return;
    } else if (creatorModalTab === 'Smart-A') {
      if (smartSubTab === 'App') {
        if (!selectedSmartApplication) return;
      } else {
        const val = smartSubTab === 'Text'
          ? smartTextValue
          : smartSubTab === 'Cmd'
            ? smartCmdValue
            : smartWebValue;
        if (!val.trim()) return;
      }
    }

    const defaultName =
      creatorModalTab === 'Multi-A'
        ? 'My Multiaction'
        : creatorModalTab === 'Smart-A'
        ? 'My Smart action'
        : 'My Action';
    const finalName = newCustomName.trim() || defaultName;

    let summaryBinding = finalName;
    let execution: DesktopExecutionDefinition | undefined;
    if (creatorModalTab === 'Multi-A') {
      const parts = Object.entries(multiGestures)
        .filter(([, value]) => value.trim())
        .map(([gesture, value]) => `${gesture}: ${value.trim()}`);
      summaryBinding = parts.length > 0 ? `${finalName} (${parts.join(', ')})` : finalName;
      execution = {
        kind: 'multi',
        gestures: Object.fromEntries(
          Object.entries(multiGestures)
            .filter(([, value]) => value.trim())
            .map(([gesture, value]) => [gesture, value.trim()])
        ) as Partial<Record<MultiGestureKey, string>>,
        tappingTermMs: Math.max(0, Number.parseInt(tappingTermMs, 10) || 200),
      };
    } else if (creatorModalTab === 'Smart-A') {
      const val = smartSubTab === 'App'
        ? selectedSmartApplication?.name || ''
        : smartSubTab === 'Text'
          ? smartTextValue
          : smartSubTab === 'Cmd'
            ? smartCmdValue
            : smartWebValue;
      summaryBinding = val.trim()
        ? `${finalName} (${smartSubTab}: ${val.trim()})`
        : finalName;
      execution = {
        kind: 'smart',
        actionType: smartSubTab,
        value: val.trim(),
        ...(smartSubTab === 'App' && selectedSmartApplication
          ? { applicationShortcutPath: selectedSmartApplication.shortcutPath }
          : {}),
      };
    } else if (creatorModalTab === 'Action') {
      if (actionAdvanceMode) {
        const advParts: string[] = [];
        const steps: DesktopExecutionStep[] = [];
        actionAdvanceSteps.forEach((step, index) => {
          const key = step.keyLabel.trim();
          if (!key) return;
          advParts.push(key);
          const hasDelay =
            index < actionAdvanceSteps.length - 1 &&
            step.delayAfterActive &&
            Boolean(step.delayAfterMs?.trim());
          if (hasDelay) advParts.push(`${step.delayAfterMs!.trim()}ms`);
          steps.push({
            kind: 'key',
            key,
            mode: step.mode,
            ...(hasDelay ? { delayAfterMs: Number.parseInt(step.delayAfterMs!, 10) } : {}),
          });
        });
        summaryBinding = advParts.length > 0 ? `${finalName} (${advParts.join(' + ')})` : finalName;
        if (steps.length > 0) execution = { kind: 'sequence', steps };
      } else if (actionTokens.length > 0) {
        const tokenCombo = actionTokens.map((token) => token.label).join(' + ');
        summaryBinding = `${finalName} (${tokenCombo})`;
        execution = { kind: 'shortcut', value: tokenCombo };
      } else if (newCustomBinding.trim()) {
        summaryBinding = `${finalName} (${newCustomBinding.trim()})`;
        execution = { kind: 'shortcut', value: newCustomBinding.trim() };
      }
    }

    const created: BasicTileItem = {
      id: editingCustomItemId || `custom-${Date.now()}`,
      main: finalName,
      listLabel: summaryBinding,
      macropadLabel: selectedEmoji ? selectedEmoji : finalName,
      iconId: selectedIconId,
      emoji: selectedEmoji,
      execution,
    };

    setCustomItemsByTab((prev) => {
      const list = prev[creatorModalTab];
      const exists = list.some((i) => i.id === created.id);
      return {
        ...prev,
        [creatorModalTab]: exists
          ? list.map((i) => (i.id === created.id ? created : i))
          : [...list, created],
      };
    });

    setIconPickerOpen(false);
    setActiveGestureDropdown(null);
    setActiveAdvanceStepDropdown(null);
    setCreatorModalTab(null);
    showToast(`Saved "${finalName}"`);
  };

  const handleDiscardCustomItem = () => {
    if (!creatorModalTab) return;
    handleOpenCreatorEditor(creatorModalTab);
    showToast('Discarded unsaved changes');
  };

  const handleDeleteCustomItem = () => {
    if (!creatorModalTab) return;
    if (editingCustomItemId) {
      setCustomItemsByTab((prev) => ({
        ...prev,
        [creatorModalTab]: prev[creatorModalTab].filter(
          (i) => i.id !== editingCustomItemId
        ),
      }));
      showToast('Deleted item');
    }
    setIconPickerOpen(false);
    setActiveGestureDropdown(null);
    setCreatorModalTab(null);
  };

  return {
    handleOpenCreatorEditor,
    handleSaveCustomItem,
    handleDiscardCustomItem,
    handleDeleteCustomItem,
  };
}
