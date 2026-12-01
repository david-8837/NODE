import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, ChevronDown, ChevronUp, X } from 'lucide-react';
import { SettingsSwitch } from './SettingsSwitch';
import { openSupportLink } from '../appSettings';
import type { BasicSection } from './ActionLibrarySidebar';
import type { ActionAdvanceStep } from './ActionCreatorDrawer';

export interface ActionCreatorActionTabProps {
  basicKeySections: BasicSection[];
  gestureKeySearch: string;
  setGestureKeySearch: (search: string) => void;
  expandedGestureSection: string | null;
  setExpandedGestureSection: (section: string | null) => void;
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

export function ActionCreatorActionTab({
  basicKeySections,
  gestureKeySearch,
  setGestureKeySearch,
  expandedGestureSection,
  setExpandedGestureSection,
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
}: ActionCreatorActionTabProps) {
  return (
        <div className="flex-1 flex flex-col">
          {/* Advance mode row */}
          <div className="flex items-center gap-[10px] mb-[12px] shrink-0">
            <span className="text-[11.5px] font-medium text-[#555555]">
              Advance mode
            </span>
            <SettingsSwitch
              checked={actionAdvanceMode}
              onChange={() => {
                setActionAdvanceMode((v) => !v);
                setActiveAdvanceStepDropdown(null);
              }}
            />
          </div>

          {!actionAdvanceMode ? (
            <div className="flex-1 flex flex-col">
              {/* Interactive Key Recording Area */}
              {actionRecordingStatus === 'idle' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (document.activeElement instanceof HTMLElement) {
                      document.activeElement.blur();
                    }
                    setActionRecordingStatus('recording');
                  }}
                  className="w-full min-h-[48px] rounded-[14px] bg-[#e2e2e2] hover:bg-[#dcdcdc] px-[14px] py-[12px] flex items-center justify-center text-[11px] text-[#555555] mb-[12px] transition-colors cursor-pointer shrink-0"
                >
                  Click here to start creating an action
                </button>
              ) : actionRecordingStatus === 'recording' ? (
                <div
                  onClick={() => {
                    if (document.activeElement instanceof HTMLElement) {
                      document.activeElement.blur();
                    }
                  }}
                  className={`w-full rounded-[14px] bg-[#e2e2e2] px-[12px] py-[10px] mb-[12px] shrink-0 transition-all ${
                    actionTokens.length > 0
                      ? 'min-h-[76px] flex flex-col justify-between gap-[8px]'
                      : 'min-h-[48px] flex items-center justify-end'
                  }`}
                >
                  {actionTokens.length > 0 && (
                    <div className="flex flex-wrap items-center gap-[6px]">
                      {actionTokens.map((tok, idx) => (
                        <React.Fragment key={tok.id}>
                          {idx > 0 && (
                            <span className="text-[11px] text-[#444444] font-medium select-none">
                              +
                            </span>
                          )}
                          <span
                            className={`h-[25px] min-w-[25px] px-[9px] rounded-full text-[10.5px] font-medium flex items-center justify-center border ${
                              tok.kind === 'modifier'
                                ? 'bg-[#dcfce7] border-[#45a11c] text-[#2d6a18]'
                                : 'bg-[#e9d5ff] border-[#9333ea] text-[#7e22ce]'
                            }`}
                          >
                            {tok.label}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end w-full">
                    <button
                      type="button"
                      disabled={actionTokens.length === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (actionTokens.length === 0) return;
                        setActionRecordingStatus('confirmed');
                      }}
                      className={`h-[26px] px-[12px] rounded-full text-[10.5px] font-medium transition-colors ${
                        actionTokens.length > 0
                          ? 'bg-white text-[#333333] hover:bg-[#0051ff] hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] cursor-pointer'
                          : 'bg-[#d5d5d5] text-[#a6a6a6] cursor-default'
                      }`}
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              ) : (
                /* Confirmed state */
                <div
                  onClick={() => {
                    if (document.activeElement instanceof HTMLElement) {
                      document.activeElement.blur();
                    }
                    setActionRecordingStatus('recording');
                  }}
                  title="Click to edit key sequence"
                  className="w-full min-h-[48px] rounded-[14px] bg-[#e2e2e2] hover:bg-[#dcdcdc] px-[12px] py-[10px] mb-[12px] flex flex-wrap items-center gap-[6px] shrink-0 transition-colors cursor-pointer"
                >
                  {actionTokens.map((tok, idx) => (
                    <React.Fragment key={tok.id}>
                      {idx > 0 && (
                        <span className="text-[11px] text-[#444444] font-medium select-none">
                          +
                        </span>
                      )}
                      <span
                        className={`h-[25px] min-w-[25px] px-[9px] rounded-full text-[10.5px] font-medium flex items-center justify-center border ${
                          tok.kind === 'modifier'
                            ? 'bg-[#dcfce7] border-[#45a11c] text-[#2d6a18]'
                            : 'bg-[#e9d5ff] border-[#9333ea] text-[#7e22ce]'
                        }`}
                      >
                        {tok.label}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* Dashed Hint Box */}
              <div className="flex-1 min-h-[230px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[24px] py-[18px] flex flex-col justify-between">
                <div>
                  <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
                    Hint
                  </h4>
                  <p className="text-[10.5px] leading-[1.38] text-[#666666] mb-[8px]">
                    Press key combination or a phrase to make an action, such as:
                  </p>
                  <ul className="list-disc pl-[16px] text-[10.5px] leading-[1.42] text-[#666666] mb-[10px] space-y-[2px]">
                    <li>Shortcuts → Ctrl/Cmd + C for copy;</li>
                    <li>
                      Text prompt → “Hello” + Enter key to record text or a phrase.
                    </li>
                  </ul>
                  <p className="text-[10.5px] leading-[1.38] text-[#666666] mb-[10px]">
                    Some keys may not be captured during recording because another app is using them.
                  </p>
                  <p className="text-[10.5px] leading-[1.38] text-[#666666]">
                    Use advance mode to add delays, choose keys manually, or insert missed keys.
                  </p>
                </div>

                <button
                  onClick={() => void openSupportLink('actions').then((result) => { if (!result.ok) showToast(result.error || 'Could not open the Actions guide'); })}
                  className="mt-[14px] text-[10.5px] text-[#5c5c5c] underline underline-offset-2 hover:text-black text-center cursor-pointer"
                >
                  Discover more about Actions
                </button>
              </div>
            </div>
          ) : (
            /* Advance Mode ON */
            <div className="flex-1 flex flex-col">
              <div className="flex flex-col">
                {actionAdvanceSteps.map((step, idx) => {
                  const isDropdownOpen = activeAdvanceStepDropdown === step.id;
                  const isMultipleSteps = actionAdvanceSteps.length > 1;
                  const isLastStep = idx === actionAdvanceSteps.length - 1;
                  const isBeingDragged = draggingAdvStep?.id === step.id;
                  const isModeHovered = hoveredModeStepId === step.id;
                  const isDelayHovered = hoveredDelayStepId === step.id;

                

  return (
                    <React.Fragment key={step.id}>
                      <motion.div
                        layout={!isBeingDragged}
                        animate={{
                          y: isBeingDragged ? draggingAdvStep.offsetY : 0,
                          scale: isBeingDragged ? 1.015 : 1,
                        }}
                        transition={
                          isBeingDragged
                            ? { duration: 0 }
                            : {
                                type: 'spring',
                                stiffness: 420,
                                damping: 32,
                              }
                        }
                        className={`h-[44px] rounded-full border border-[#dfdfdf] bg-[#ebebeb]/70 px-[9px] flex items-center gap-[6px] relative ${
                          isBeingDragged
                            ? 'z-40 shadow-[0_10px_24px_rgba(0,0,0,0.12)] bg-[#efefef]'
                            : 'z-10'
                        }`}
                      >
                        {/* Left 6-dot drag handle circle */}
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            if (e.button !== 0) return;
                            e.stopPropagation();
                            setActiveAdvanceStepDropdown(null);
                            advStepDragRef.current = {
                              id: step.id,
                              startY: e.clientY,
                            };
                            setDraggingAdvStep({
                              id: step.id,
                              offsetY: 0,
                            });
                          }}
                          title="Hold and drag to move"
                          className="w-[25px] h-[25px] rounded-full bg-white hover:bg-neutral-50 flex items-center justify-center text-[#444444] shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0 cursor-grab active:cursor-grabbing"
                        >
                          <svg
                            width="7"
                            height="11"
                            viewBox="0 0 8 12"
                            fill="currentColor"
                          >
                            <circle cx="2" cy="2" r="1.1" />
                            <circle cx="6" cy="2" r="1.1" />
                            <circle cx="2" cy="6" r="1.1" />
                            <circle cx="6" cy="6" r="1.1" />
                            <circle cx="2" cy="10" r="1.1" />
                            <circle cx="6" cy="10" r="1.1" />
                          </svg>
                        </button>

                        {/* Center Assign Key dropdown pill */}
                        <div className="flex-1 relative min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isDropdownOpen) {
                                setActiveAdvanceStepDropdown(null);
                              } else {
                                setActiveAdvanceStepDropdown(step.id);
                                setGestureKeySearch('');
                              }
                            }}
                            className={`w-full h-[25px] rounded-full bg-white px-[11px] flex items-center justify-between text-[10.5px] text-[#555555] shadow-[0_1px_2px_rgba(0,0,0,0.03)] border transition-colors cursor-pointer ${
                              isDropdownOpen
                                ? 'border-[#0051ff]'
                                : 'border-transparent hover:border-[#0051ff]'
                            }`}
                          >
                            <span className="truncate">
                              {step.keyLabel || 'Assign Key'}
                            </span>
                            {isDropdownOpen ? (
                              <ChevronUp className="w-[11px] h-[11px] text-[#444] shrink-0" />
                            ) : (
                              <ChevronDown className="w-[11px] h-[11px] text-[#444] shrink-0" />
                            )}
                          </button>

                          <AnimatePresence>
                            {isDropdownOpen && (
                              <motion.div
                                initial={{
                                  opacity: 0,
                                  y: -4,
                                  scale: 0.96,
                                }}
                                animate={{
                                  opacity: 1,
                                  y: 0,
                                  scale: 1,
                                }}
                                exit={{
                                  opacity: 0,
                                  y: -4,
                                  scale: 0.96,
                                }}
                                transition={{
                                  duration: 0.2,
                                  ease: [0.32, 0.72, 0, 1],
                                }}
                                className="absolute top-[30px] left-0 right-0 bg-white dark:bg-[#27272a] rounded-[16px] shadow-[0_6px_20px_rgba(0,0,0,0.12)] border border-black/[0.05] dark:border-white/10 overflow-hidden z-50"
                              >
                                <div className="h-[30px] bg-[#e6e6e6] dark:bg-[#323236] px-[10px] flex items-center gap-[6px]">
                                  <Search className="w-[10.5px] h-[10.5px] text-[#555555] dark:text-zinc-300 stroke-[2] shrink-0" />
                                  <input
                                    type="text"
                                    value={gestureKeySearch}
                                    onChange={(e) =>
                                      setGestureKeySearch(e.target.value)
                                    }
                                    placeholder="Search a key"
                                    className="w-full bg-transparent text-[10px] text-[#333333] dark:text-zinc-100 placeholder:text-[#9c9c9c] dark:placeholder:text-zinc-400 focus:outline-none"
                                  />
                                </div>

                                <div className="max-h-[220px] overflow-y-auto list-accordion-scroll divide-y divide-[#eeeeee] dark:divide-white/10">
                                  {basicKeySections
                                    .filter((sec) => sec.title !== 'Internal')
                                    .map((sec) => {
                                      const matchingItems = sec.items.filter((it) => {
                                        if (!gestureKeySearch.trim()) return true;
                                        const q = gestureKeySearch.toLowerCase();
                                        const lbl = (
                                          it.listLabel ||
                                          it.main.replace(/\n/g, ' ')
                                        ).toLowerCase();
                                        return lbl.includes(q);
                                      });
                                      if (matchingItems.length === 0) return null;
                                      const isSecOpen =
                                        expandedGestureSection === sec.title ||
                                        !!gestureKeySearch.trim();
                                    

  return (
                                        <div key={sec.title}>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedGestureSection(
                                                expandedGestureSection === sec.title
                                                  ? null
                                                  : sec.title
                                              )
                                            }
                                            className={`w-full h-[28px] px-[11px] flex items-center justify-between text-[10.5px] font-normal transition-colors cursor-pointer ${
                                              isSecOpen
                                                ? 'bg-[#0051ff] text-white'
                                                : 'bg-white text-[#555555] hover:bg-[#0051ff] hover:text-white'
                                            }`}
                                          >
                                            <span className="truncate">
                                              {sec.title}
                                            </span>
                                            {isSecOpen ? (
                                              <ChevronUp className="w-[11px] h-[11px] shrink-0" />
                                            ) : (
                                              <ChevronDown className="w-[11px] h-[11px] shrink-0" />
                                            )}
                                          </button>
                                          <AnimatePresence initial={false}>
                                            {isSecOpen && (
                                              <motion.div
                                                initial={{
                                                  height: 0,
                                                  opacity: 0,
                                                }}
                                                animate={{
                                                  height: 'auto',
                                                  opacity: 1,
                                                }}
                                                exit={{
                                                  height: 0,
                                                  opacity: 0,
                                                }}
                                                transition={{ duration: 0.2 }}
                                                className="bg-white py-[2px] overflow-hidden"
                                              >
                                                {matchingItems.map((it) => {
                                                  const itemName =
                                                    it.listLabel ||
                                                    it.main.replace(/\n/g, ' ');
                                                

  return (
                                                    <button
                                                      key={it.id}
                                                      type="button"
                                                      onClick={() => {
                                                        setActionAdvanceSteps((prev) =>
                                                          prev.map((s) =>
                                                            s.id === step.id
                                                              ? {
                                                                  ...s,
                                                                  keyLabel:
                                                                    it.isClearIcon
                                                                      ? ''
                                                                      : itemName,
                                                                }
                                                              : s
                                                          )
                                                        );
                                                        setActiveAdvanceStepDropdown(
                                                          null
                                                        );
                                                      }}
                                                      className="w-full h-[25px] px-[12px] text-left text-[10.5px] text-[#555555] hover:bg-[#0051ff] hover:text-white transition-colors flex items-center cursor-pointer"
                                                    >
                                                      {itemName}
                                                    </button>
                                                  );
                                                })}
                                              </motion.div>
                                            )}
                                          </AnimatePresence>
                                        </div>
                                      );
                                    })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Key Mode Toggle Button */}
                        <div className="relative shrink-0">
                          <AnimatePresence>
                            {isModeHovered && (
                              <motion.div
                                initial={{
                                  opacity: 0,
                                  y: 3,
                                  scale: 0.95,
                                }}
                                animate={{
                                  opacity: 1,
                                  y: 0,
                                  scale: 1,
                                }}
                                exit={{
                                  opacity: 0,
                                  y: 2,
                                  scale: 0.95,
                                }}
                                transition={{ duration: 0.16 }}
                                className="absolute -top-[27px] left-1/2 -translate-x-1/2 h-[21px] px-[10px] rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] flex items-center justify-center text-[10px] font-medium text-[#333333] whitespace-nowrap pointer-events-none z-50"
                              >
                                {step.mode === 'press-release'
                                  ? 'Press & release'
                                  : 'Press'}
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <button
                            type="button"
                            onMouseEnter={() =>
                              setHoveredModeStepId(step.id)
                            }
                            onMouseLeave={() =>
                              setHoveredModeStepId((prev) =>
                                prev === step.id ? null : prev
                              )
                            }
                            onClick={() =>
                              setActionAdvanceSteps((prev) =>
                                prev.map((s) =>
                                  s.id === step.id
                                    ? {
                                        ...s,
                                        mode:
                                          s.mode === 'press-release'
                                            ? 'press'
                                            : 'press-release',
                                      }
                                    : s
                                )
                              )
                            }
                            className="w-[25px] h-[25px] rounded-full bg-white hover:bg-[#0051ff] text-[#444444] hover:text-white flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer"
                          >
                            {step.mode === 'press-release' ? (
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 12 12"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.35"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M4.2 8.5V3M4.2 3L2.4 4.8M4.2 3L6 4.8" />
                                <path d="M7.8 3.5V9M7.8 9L6 7.2M7.8 9L9.6 7.2" />
                              </svg>
                            ) : (
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 12 12"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.35"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M6 2.2V6.8M6 6.8L4.1 4.9M6 6.8L7.9 4.9" />
                                <circle
                                  cx="6"
                                  cy="9.4"
                                  r="1.15"
                                  fill="currentColor"
                                  stroke="none"
                                />
                              </svg>
                            )}
                          </button>
                        </div>

                        {/* Conditional X Delete Button */}
                        {isMultipleSteps && (
                          <button
                            type="button"
                            onClick={() =>
                              setActionAdvanceSteps((prev) =>
                                prev.filter((s) => s.id !== step.id)
                              )
                            }
                            title="Remove key input"
                            className="w-[25px] h-[25px] rounded-full bg-white hover:bg-[#e01b24] text-[#555555] hover:text-white flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0 transition-colors cursor-pointer"
                          >
                            <X className="w-[11px] h-[11px] stroke-[1.7]" />
                          </button>
                        )}
                      </motion.div>

                      {/* Between two Assign Key capsules */}
                      {!isLastStep && (
                        <div
                          onMouseEnter={() =>
                            setHoveredDelayStepId(step.id)
                          }
                          onMouseLeave={() =>
                            setHoveredDelayStepId((prev) =>
                              prev === step.id ? null : prev
                            )
                          }
                          className="min-h-[28px] py-[4px] flex items-center justify-center"
                        >
                          {step.delayAfterActive &&
                          (isDelayHovered || editingDelayStepId === step.id) ? (
                            <motion.div
                              initial={{
                                opacity: 0,
                                scale: 0.92,
                              }}
                              animate={{ opacity: 1, scale: 1 }}
                              onClick={(e) => {
                                setEditingDelayStepId(step.id);
                                const inputEl = e.currentTarget.querySelector(
                                  'input'
                                ) as HTMLInputElement | null;
                                if (
                                  inputEl &&
                                  document.activeElement !== inputEl
                                ) {
                                  inputEl.focus();
                                }
                              }}
                              className="h-[26px] px-[11px] rounded-full bg-[#e2e2e2] hover:bg-[#dcdcdc] flex items-center gap-[5px] text-[10.5px] text-[#555555] cursor-text transition-colors"
                            >
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 12 12"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="shrink-0 mr-[3px]"
                              >
                                <circle cx="6" cy="6" r="4.6" />
                                <path d="M6 3.5V6L7.6 7" />
                              </svg>
                              <input
                                type="text"
                                inputMode="numeric"
                                autoFocus={editingDelayStepId === step.id}
                                value={step.delayAfterMs ?? '200'}
                                onFocus={(e) => {
                                  setEditingDelayStepId(step.id);
                                  const len = e.currentTarget.value.length;
                                  e.currentTarget.setSelectionRange(len, len);
                                }}
                                onChange={(e) => {
                                  const val = e.target.value.replace(
                                    /[^0-9]/g,
                                    ''
                                  );
                                  setActionAdvanceSteps((prev) =>
                                    prev.map((s) =>
                                      s.id === step.id
                                        ? {
                                            ...s,
                                            delayAfterMs: val,
                                          }
                                        : s
                                    )
                                  );
                                }}
                                onBlur={() => {
                                  setEditingDelayStepId((prev) =>
                                    prev === step.id ? null : prev
                                  );
                                  setActionAdvanceSteps((prev) =>
                                    prev.map((s) =>
                                      s.id === step.id &&
                                      !(s.delayAfterMs || '').trim()
                                        ? {
                                            ...s,
                                            delayAfterMs: '200',
                                          }
                                        : s
                                    )
                                  );
                                }}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === 'Enter') {
                                    setActionAdvanceSteps((prev) =>
                                      prev.map((s) =>
                                        s.id === step.id &&
                                        !(s.delayAfterMs || '').trim()
                                          ? {
                                              ...s,
                                              delayAfterMs: '200',
                                            }
                                          : s
                                      )
                                    );
                                    setEditingDelayStepId(null);
                                    e.currentTarget.blur();
                                  }
                                }}
                                style={{
                                  width: `${Math.max(
                                    2,
                                    (step.delayAfterMs ?? '200').length
                                  )}ch`,
                                }}
                                className="min-w-[20px] max-w-[54px] bg-transparent text-right text-[10.5px] font-medium text-[#444444] caret-[#333333] focus:outline-none tabular-nums"
                              />
                              <span className="text-[#555555] select-none">
                                ms
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingDelayStepId((prev) =>
                                    prev === step.id ? null : prev
                                  );
                                  setActionAdvanceSteps((prev) =>
                                    prev.map((s) =>
                                      s.id === step.id
                                        ? {
                                            ...s,
                                            delayAfterActive: false,
                                            delayAfterMs: '200',
                                          }
                                        : s
                                    )
                                  );
                                }}
                                title="Remove delay"
                                className="text-[#555555] hover:text-black ml-[3px] cursor-pointer"
                              >
                                <X className="w-[10.5px] h-[10.5px] stroke-[1.7]" />
                              </button>
                            </motion.div>
                          ) : isDelayHovered ? (
                            <motion.button
                              type="button"
                              initial={{
                                opacity: 0,
                                scale: 0.9,
                              }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.15 }}
                              onClick={() => {
                                setActionAdvanceSteps((prev) =>
                                  prev.map((s) =>
                                    s.id === step.id
                                      ? {
                                          ...s,
                                          delayAfterActive: true,
                                          delayAfterMs:
                                            s.delayAfterMs || '200',
                                        }
                                      : s
                                  )
                                );
                                setEditingDelayStepId(step.id);
                              }}
                              className="h-[25px] px-[11px] rounded-full bg-[#0051ff] text-white text-[10.5px] font-medium flex items-center gap-[5px] shadow-[0_2px_8px_rgba(0,81,255,0.28)] cursor-pointer"
                            >
                              <svg
                                width="11"
                                height="11"
                                viewBox="0 0 12 12"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.35"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <circle cx="6" cy="6" r="4.6" />
                                <path d="M6 3.5V6L7.6 7" />
                              </svg>
                              <span>Delay</span>
                            </motion.button>
                          ) : (
                            <div
                              onClick={() => {
                                setHoveredDelayStepId(step.id);
                                if (step.delayAfterActive) {
                                  setEditingDelayStepId(step.id);
                                }
                              }}
                              title={
                                step.delayAfterActive
                                  ? `Delay: ${
                                      step.delayAfterMs || '200'
                                    } ms`
                                  : 'Add delay'
                              }
                              className="w-[48px] h-[8px] rounded-full bg-[#dcdcdc] transition-all cursor-pointer"
                            />
                          )}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* + Key-input Pill Button */}
              <button
                type="button"
                onClick={() =>
                  setActionAdvanceSteps((prev) => [
                    ...prev,
                    {
                      id: `adv-step-${Date.now()}-${Math.random()}`,
                      keyLabel: '',
                      mode: 'press-release',
                      delayAfterActive: false,
                      delayAfterMs: '200',
                    },
                  ])
                }
                className="mx-auto mt-[10px] h-[28px] px-[14px] rounded-full bg-[#e2e2e2] hover:bg-[#d8d8d8] text-[10.5px] font-medium text-[#444444] flex items-center gap-[5px] transition-colors cursor-pointer"
              >
                <span>+</span>
                <span>Key-input</span>
              </button>
            </div>
          )}
        </div>
  );
}
