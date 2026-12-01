import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { InfoCircleIcon } from './UiIcons';
import { CustomPickerIcon } from './CustomPickerIcon';
import { IconPickerPopover, type IconPickerPopoverProps } from './IconPickerPopover';
import { ActionCreatorMultiTab } from './ActionCreatorMultiTab';
import { ActionCreatorSmartTab } from './ActionCreatorSmartTab';
import { ActionCreatorActionTab } from './ActionCreatorActionTab';
import type { InstalledApplication } from '../appSettings';
import type { MultiGestureKey } from '../actionExecution';
import type { MappingTabId } from '../presetLibrary';
import type { BasicSection } from './ActionLibrarySidebar';
export interface ActionAdvanceStep {
  id: string;
  keyLabel: string;
  mode: 'press-release' | 'press';
  delayAfterActive?: boolean;
  delayAfterMs?: string;
}

export interface ActionCreatorDrawerProps {
  creatorModalTab: Exclude<MappingTabId, 'Basic'>;
  onClose: () => void;
  activeTooltip: string | null;
  setActiveTooltip: (tooltip: 'drawer-mapping' | null) => void;
  handleToggleIconPicker: () => Promise<void> | void;
  selectedIconId?: string;
  selectedEmoji?: string;
  newCustomName: string;
  setNewCustomName: (name: string) => void;
  handleSaveCustomItem: () => void;
  handleDiscardCustomItem: () => void;
  editingCustomItemId: string | null;
  customItemDeleteConfirm: boolean;
  setCustomItemDeleteConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  handleDeleteCustomItem: () => void;
  iconPickerProps: IconPickerPopoverProps;

  // Multi-Action
  multiGestures: Record<MultiGestureKey, string>;
  setMultiGestures: React.Dispatch<React.SetStateAction<Record<MultiGestureKey, string>>>;
  activeGestureDropdown: MultiGestureKey | null;
  setActiveGestureDropdown: (gesture: MultiGestureKey | null) => void;
  gestureKeySearch: string;
  setGestureKeySearch: (search: string) => void;
  expandedGestureSection: string | null;
  setExpandedGestureSection: (section: string | null) => void;
  basicKeySections: BasicSection[];
  tappingTermMs: string;
  setTappingTermMs: (term: string) => void;

  // Smart-Action
  smartSubTab: 'Text' | 'Cmd' | 'Web' | 'App';
  setSmartSubTab: (tab: 'Text' | 'Cmd' | 'Web' | 'App') => void;
  smartTextValue: string;
  setSmartTextValue: (val: string) => void;
  smartCmdValue: string;
  setSmartCmdValue: (val: string) => void;
  smartWebValue: string;
  setSmartWebValue: (val: string) => void;
  smartAppValue: string;
  setSmartAppValue: (val: string) => void;
  smartAppDropdownOpen: boolean;
  setSmartAppDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedSmartApplication: InstalledApplication | null;
  setSelectedSmartApplication: (app: InstalledApplication | null) => void;
  installedApplications: InstalledApplication[];
  installedApplicationsLoading: boolean;
  installedApplicationsError: string | null;
  loadInstalledApplications: () => Promise<void>;

  // Action
  actionAdvanceMode: boolean;
  setActionAdvanceMode: React.Dispatch<React.SetStateAction<boolean>>;
  actionRecordingStatus: 'idle' | 'recording' | 'confirmed';
  setActionRecordingStatus: React.Dispatch<React.SetStateAction<'idle' | 'recording' | 'confirmed'>>;
  actionTokens: { id: string; label: string; kind: 'text' | 'modifier' | 'special' }[];
  actionAdvanceSteps: ActionAdvanceStep[];
  setActionAdvanceSteps: React.Dispatch<React.SetStateAction<ActionAdvanceStep[]>>;
  activeAdvanceStepDropdown: string | null;
  setActiveAdvanceStepDropdown: (id: string | null) => void;
  editingDelayStepId: string | null;
  setEditingDelayStepId: React.Dispatch<React.SetStateAction<string | null>>;
  draggingAdvStep: { id: string; offsetY: number } | null;
  advStepDragRef: React.MutableRefObject<{ id: string; startY: number } | null>;
  setDraggingAdvStep: React.Dispatch<React.SetStateAction<{ id: string; offsetY: number } | null>>;
  hoveredModeStepId: string | null;
  setHoveredModeStepId: React.Dispatch<React.SetStateAction<string | null>>;
  hoveredDelayStepId: string | null;
  setHoveredDelayStepId: React.Dispatch<React.SetStateAction<string | null>>;
  showToast: (msg: string) => void;
}

export function ActionCreatorDrawer({
  creatorModalTab,
  onClose,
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
  iconPickerProps,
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
}: ActionCreatorDrawerProps) {
  return (
    <motion.div
      key={`creator-editor-${creatorModalTab}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.26, ease: 'easeInOut' }}
      className="action-creator-drawer flex-1 flex flex-col overflow-y-auto px-[15px] pt-[18px] pb-[16px] relative"
    >
      {/* Top Header: <- (left) | Title (i) (center) */}
      <div className="flex items-center justify-between shrink-0 mb-[16px] relative">
        <button
          onClick={onClose}
          aria-label="Back to Key Mapping"
          className="w-6 h-6 rounded-full border-[1.5px] border-transparent hover:border-[#0051ff] flex items-center justify-center text-[#555555] hover:text-black transition-all cursor-pointer"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M13 8H3M3 8L7 4M3 8L7 12" />
          </svg>
        </button>

        <div className="flex items-center gap-[5px] text-[#555555] text-[12.5px] font-medium">
          <span>
            {creatorModalTab === 'Multi-A'
              ? 'Multi Action editing'
              : 'Action editing'}
          </span>
          <button
            onMouseEnter={() => setActiveTooltip('drawer-mapping')}
            onMouseLeave={() => setActiveTooltip(null)}
            onClick={() =>
              setActiveTooltip(
                activeTooltip === 'drawer-mapping' ? null : 'drawer-mapping'
              )
            }
            className="text-[#666666] hover:text-[#222] cursor-pointer"
          >
            <InfoCircleIcon />
          </button>
        </div>

        <div className="w-6" />

        <AnimatePresence>
          {activeTooltip === 'drawer-mapping' && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
              className="absolute top-[28px] right-[4px] w-[226px] bg-[#ececec] rounded-[16px] px-[18px] py-[15px] shadow-[0_3px_10px_rgba(0,0,0,0.06)] border border-black/[0.04] text-left z-50 pointer-events-none"
            >
              <div className="text-[13px] font-semibold text-[#5e5e5e] mb-[7px]">
                {creatorModalTab === 'Multi-A'
                  ? 'Multi Action editing'
                  : 'Action editing'}
              </div>
              <p className="text-[11px] leading-[1.36] text-[#686868]">
                {creatorModalTab === 'Multi-A'
                  ? 'Configure up to 4 gesture triggers (On Tap, Double Tap, On Hold, Tap + Hold) and assign an icon.'
                  : 'Create a custom Smart Action or macro, pick an icon or emoji, and save it to your library.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Identity Row: 62x62 Icon Button + Name Input + Save/Discard/Delete */}
      <div className="flex items-start gap-[10px] shrink-0 relative">
        <button
          onClick={() => void handleToggleIconPicker()}
          title="Select Icon or Emoji"
          className="w-[62px] h-[62px] rounded-[12px] bg-[#2f2f2f] hover:bg-[#252525] border-[1.5px] border-transparent hover:border-[#0051ff] flex items-center justify-center text-white shrink-0 transition-all cursor-pointer"
        >
          {selectedIconId ? (
            <CustomPickerIcon id={selectedIconId} size={26} />
          ) : selectedEmoji ? (
            <span className="text-[26px] leading-none">
              {selectedEmoji}
            </span>
          ) : (
            <svg
              width="26"
              height="26"
              viewBox="0 0 26 26"
              fill="none"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <circle cx="13" cy="13" r="11" />
              <path d="M13 8.5V17.5M8.5 13H17.5" />
            </svg>
          )}
        </button>

        <div className="flex-1 flex flex-col gap-[8px] min-w-0">
          {/* Editable Name Input Pill */}
          <div className="h-[25px] rounded-full bg-[#e2e2e2] px-[10px] flex items-center gap-[6px]">
            <svg
              width="10"
              height="10"
              viewBox="0 0 12 12"
              fill="none"
              stroke="#666666"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="M8.5 1.5L10.5 3.5L4 10H2V8L8.5 1.5Z" />
            </svg>
            <input
              type="text"
              value={newCustomName}
              onChange={(e) => setNewCustomName(e.target.value)}
              placeholder={
                creatorModalTab === 'Multi-A'
                  ? 'My Multiaction'
                  : creatorModalTab === 'Smart-A'
                  ? 'My Smart action'
                  : 'My Action'
              }
              className="w-full bg-transparent text-[11px] text-[#444444] placeholder:text-[#888888] focus:outline-none"
            />
          </div>

          {/* Save (Green Hover) | Discard (Yellow/Orange Hover) | Delete (Red Hover) */}
          {(() => {
            const canSave =
              creatorModalTab === 'Action'
                ? actionAdvanceMode
                  ? actionAdvanceSteps.some((s) => !!s.keyLabel.trim())
                  : actionTokens.length > 0
                : creatorModalTab === 'Multi-A'
                ? Object.values(multiGestures).some((v) => !!v.trim())
                : smartSubTab === 'App'
                  ? !!selectedSmartApplication
                  : smartSubTab === 'Text'
                    ? !!smartTextValue.trim()
                    : smartSubTab === 'Cmd'
                      ? !!smartCmdValue.trim()
                      : !!smartWebValue.trim();
            const canDelete = !!editingCustomItemId;

          

  return (
              <AnimatePresence mode="popLayout" initial={false}>
                {customItemDeleteConfirm && canDelete ? (
                  <motion.div
                    key="creator-delete-confirm"
                    layout
                    initial={{ opacity: 0, scale: 0.9, y: 3 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -3 }}
                    transition={{
                      type: 'spring',
                      stiffness: 540,
                      damping: 30,
                      mass: 0.65,
                    }}
                    className="flex items-center gap-[6px]"
                  >
                    <motion.button
                      type="button"
                      layout
                      initial={{ opacity: 0, x: -10, scale: 0.88 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -8, scale: 0.88 }}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setCustomItemDeleteConfirm(false)}
                      className="h-[29px] px-[12px] rounded-full bg-white hover:bg-neutral-50 border-[1.5px] border-transparent hover:border-[#0051ff] text-[10.5px] font-medium text-[#444444] shadow-[0_1px_3px_rgba(0,0,0,0.06)] cursor-pointer shrink-0"
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      type="button"
                      layout
                      initial={{ opacity: 0, x: 14, scale: 0.86 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 12, scale: 0.86 }}
                      whileHover={{
                        scale: 1.03,
                        boxShadow: '0 5px 16px rgba(220, 0, 0, 0.34)',
                      }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleDeleteCustomItem}
                      className="flex-1 h-[29px] rounded-full bg-gradient-to-r from-[#e01b24] via-[#ff2934] to-[#c40000] text-white text-[10.5px] font-semibold flex items-center justify-center gap-[5px] shadow-[0_2px_10px_rgba(220,0,0,0.26)] cursor-pointer"
                    >
                      <motion.svg
                        width="11"
                        height="11"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ rotate: -16, scale: 0.85 }}
                        animate={{ rotate: [0, -14, 10, -6, 0], scale: 1 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="shrink-0"
                      >
                        <path d="M2.5 4.2H13.5" />
                        <path d="M5.8 4.2V2.8C5.8 2.35 6.15 2 6.6 2H9.4C9.85 2 10.2 2.35 10.2 2.8V4.2" />
                        <path d="M4.2 4.2L4.8 13C4.85 13.55 5.3 14 5.85 14H10.15C10.7 14 11.15 13.55 11.2 13L11.8 4.2" />
                      </motion.svg>
                      <span>Click to delete</span>
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="creator-normal-actions"
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      type: 'spring',
                      stiffness: 520,
                      damping: 32,
                      mass: 0.65,
                    }}
                    className="grid grid-cols-3 gap-[6px]"
                  >
                    <motion.button
                      type="button"
                      whileHover={canSave ? { scale: 1.03 } : undefined}
                      whileTap={canSave ? { scale: 0.95 } : undefined}
                      disabled={!canSave}
                      onClick={handleSaveCustomItem}
                      className={`h-[29px] rounded-full text-[10.5px] font-medium transition-colors ${
                        canSave
                          ? 'bg-white text-[#444444] hover:bg-[#2ec27e] hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer'
                          : 'bg-[#dadada] text-[#b0b0b0] cursor-not-allowed'
                      }`}
                    >
                      Save
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={canSave ? { scale: 1.03 } : undefined}
                      whileTap={canSave ? { scale: 0.95 } : undefined}
                      disabled={!canSave}
                      onClick={handleDiscardCustomItem}
                      className={`h-[29px] rounded-full text-[10.5px] font-medium transition-colors ${
                        canSave
                          ? 'bg-white text-[#444444] hover:bg-[#f59e0b] hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer'
                          : 'bg-[#dadada] text-[#b0b0b0] cursor-not-allowed'
                      }`}
                    >
                      Discard
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={canDelete ? { scale: 1.04 } : undefined}
                      whileTap={canDelete ? { scale: 0.94 } : undefined}
                      disabled={!canDelete}
                      onClick={() => setCustomItemDeleteConfirm(true)}
                      className={`h-[29px] rounded-full text-[10.5px] font-medium transition-colors ${
                        canDelete
                          ? 'bg-white text-[#444444] hover:bg-[#e01b24] hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] cursor-pointer'
                          : 'bg-[#dadada] text-[#b0b0b0] cursor-not-allowed'
                      }`}
                    >
                      Delete
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            );
          })()}
        </div>

        {/* SELECT ICON / EMOJI POPOVER DRAWER */}
        <IconPickerPopover {...iconPickerProps} />
      </div>

      {/* Notched Center Horizontal Divider Line */}
      <div className="my-[12px] w-full shrink-0">
        <svg
          width="100%"
          height="12"
          viewBox="0 0 302 12"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M 0 1.5 H 136 C 142 1.5 144 10 151 10 C 158 10 160 1.5 166 1.5 H 302"
            stroke="#dcdcdc"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* ========================================================= */}
      {/* EDITOR BODY: MULTI-A vs SMART-A vs ACTION                 */}
      {/* ========================================================= */}
      {creatorModalTab === 'Multi-A' ? (
        <ActionCreatorMultiTab
          multiGestures={multiGestures}
          setMultiGestures={setMultiGestures}
          activeGestureDropdown={activeGestureDropdown}
          setActiveGestureDropdown={setActiveGestureDropdown}
          gestureKeySearch={gestureKeySearch}
          setGestureKeySearch={setGestureKeySearch}
          expandedGestureSection={expandedGestureSection}
          setExpandedGestureSection={setExpandedGestureSection}
          basicKeySections={basicKeySections}
          tappingTermMs={tappingTermMs}
          setTappingTermMs={setTappingTermMs}
          showToast={showToast}
        />
      ) : creatorModalTab === 'Smart-A' ? (
        <ActionCreatorSmartTab
          smartSubTab={smartSubTab}
          setSmartSubTab={setSmartSubTab}
          smartTextValue={smartTextValue}
          setSmartTextValue={setSmartTextValue}
          smartCmdValue={smartCmdValue}
          setSmartCmdValue={setSmartCmdValue}
          smartWebValue={smartWebValue}
          setSmartWebValue={setSmartWebValue}
          smartAppValue={smartAppValue}
          setSmartAppValue={setSmartAppValue}
          smartAppDropdownOpen={smartAppDropdownOpen}
          setSmartAppDropdownOpen={setSmartAppDropdownOpen}
          selectedSmartApplication={selectedSmartApplication}
          setSelectedSmartApplication={setSelectedSmartApplication}
          installedApplications={installedApplications}
          installedApplicationsLoading={installedApplicationsLoading}
          installedApplicationsError={installedApplicationsError}
          loadInstalledApplications={loadInstalledApplications}
          showToast={showToast}
        />
      ) : (
        <ActionCreatorActionTab
          basicKeySections={basicKeySections}
          gestureKeySearch={gestureKeySearch}
          setGestureKeySearch={setGestureKeySearch}
          expandedGestureSection={expandedGestureSection}
          setExpandedGestureSection={setExpandedGestureSection}
          actionAdvanceMode={actionAdvanceMode}
          setActionAdvanceMode={setActionAdvanceMode}
          actionRecordingStatus={actionRecordingStatus}
          setActionRecordingStatus={setActionRecordingStatus}
          actionTokens={actionTokens}
          actionAdvanceSteps={actionAdvanceSteps}
          setActionAdvanceSteps={setActionAdvanceSteps}
          activeAdvanceStepDropdown={activeAdvanceStepDropdown}
          setActiveAdvanceStepDropdown={setActiveAdvanceStepDropdown}
          editingDelayStepId={editingDelayStepId}
          setEditingDelayStepId={setEditingDelayStepId}
          draggingAdvStep={draggingAdvStep}
          advStepDragRef={advStepDragRef}
          setDraggingAdvStep={setDraggingAdvStep}
          hoveredModeStepId={hoveredModeStepId}
          setHoveredModeStepId={setHoveredModeStepId}
          hoveredDelayStepId={hoveredDelayStepId}
          setHoveredDelayStepId={setHoveredDelayStepId}
          showToast={showToast}
        />
      )}
    </motion.div>
  );
}

export default ActionCreatorDrawer;
