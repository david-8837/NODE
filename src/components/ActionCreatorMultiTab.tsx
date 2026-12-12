import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, ChevronDown, ChevronUp, X } from 'lucide-react';
import { openSupportLink } from '../appSettings';
import {
  computeRecommendedTappingTerm,
  TAPPING_TERM_PRESETS,
  type CalibrationSample,
} from '../multiActionCalibration';
import type { MultiGestureKey } from '../actionExecution';
import type { BasicSection } from './ActionLibrarySidebar';

export interface ActionCreatorMultiTabProps {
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
  showToast: (msg: string) => void;
}

export function ActionCreatorMultiTab({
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
  showToast,
}: ActionCreatorMultiTabProps) {
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [samples, setSamples] = useState<CalibrationSample[]>([]);
  const [isPressingPad, setIsPressingPad] = useState(false);
  const [calibrationDeviceConnected, setCalibrationDeviceConnected] = useState(false);
  const pressStartRef = useRef<number | null>(null);
  const pressedSlotRef = useRef<string | null>(null);
  const lastReleaseRef = useRef<number | null>(null);

  const calibrationSummary = computeRecommendedTappingTerm(samples);

  useEffect(() => {
    if (!calibrationOpen) {
      setIsPressingPad(false);
      pressStartRef.current = null;
      pressedSlotRef.current = null;
      return;
    }

    const bridge = window.macropad;
    if (!bridge) {
      setCalibrationDeviceConnected(false);
      return;
    }

    let active = true;
    const unsubscribeStatus = bridge.onStatus((status) => {
      setCalibrationDeviceConnected(status.state === 'connected');
      if (status.state !== 'connected') {
        pressStartRef.current = null;
        pressedSlotRef.current = null;
        setIsPressingPad(false);
      }
    });
    void bridge.getStatus().then((status) => {
      if (active) setCalibrationDeviceConnected(status.state === 'connected');
    });

    const unsubscribeEvent = bridge.onEvent((rawEvent) => {
      if (!rawEvent || typeof rawEvent !== 'object') return;
      const event = rawEvent as { type?: unknown; slotId?: unknown; pressed?: unknown };
      if (
        (event.type !== 'matrix_state' && event.type !== 'hardware_trigger') ||
        typeof event.slotId !== 'string' ||
        typeof event.pressed !== 'boolean'
      ) return;

      const now = performance.now();
      if (event.pressed) {
        if (pressedSlotRef.current !== null) return;
        pressedSlotRef.current = event.slotId;
        pressStartRef.current = now;
        setIsPressingPad(true);
        return;
      }

      if (pressedSlotRef.current !== event.slotId || pressStartRef.current === null) return;
      const pressDurationMs = Math.max(10, Math.round(now - pressStartRef.current));
      const gapFromPreviousMs = lastReleaseRef.current !== null
        ? Math.max(0, Math.round(pressStartRef.current - lastReleaseRef.current))
        : undefined;
      pressStartRef.current = null;
      pressedSlotRef.current = null;
      lastReleaseRef.current = now;
      setIsPressingPad(false);
      setSamples((previous) => [...previous.slice(-5), { pressDurationMs, gapFromPreviousMs }]);
    });

    return () => {
      active = false;
      unsubscribeEvent();
      unsubscribeStatus();
      pressStartRef.current = null;
      pressedSlotRef.current = null;
      setIsPressingPad(false);
    };
  }, [calibrationOpen]);

  return (
        <div className="flex-1 flex flex-col">
          {/* 4 Gesture Assignment Rows */}
          <div className="space-y-[7px] mb-[12px]">
            {(
              [
                { key: 'onTap', label: 'On Tap' },
                { key: 'doubleTap', label: 'Double Tap' },
                { key: 'onHold', label: 'On Hold' },
                { key: 'tapHold', label: 'Tap + Hold' },
              ] as { key: MultiGestureKey; label: string }[]
            ).map((gesture) => {
              const isDropdownOpen = activeGestureDropdown === gesture.key;
              const assignedVal = multiGestures[gesture.key];
            

  return (
                <div
                  key={gesture.key}
                  className="h-[44px] rounded-full border border-[#dedede] bg-transparent pl-[14px] pr-[8px] flex items-center justify-between relative"
                >
                  <span className="text-[11px] text-[#555555] font-normal">
                    {gesture.label}
                  </span>

                  <div className="flex items-center gap-[5px] relative">
                    <button
                      aria-expanded={isDropdownOpen}
                      onClick={() => {
                        if (isDropdownOpen) {
                          setActiveGestureDropdown(null);
                        } else {
                          setActiveGestureDropdown(gesture.key);
                          setGestureKeySearch('');
                        }
                      }}
                      className={`multi-action-assign ${isDropdownOpen ? 'multi-action-assign-active' : ''} w-[126px] h-[25px] rounded-full bg-white px-[11px] flex items-center justify-between text-[10px] text-[#555555] shadow-[0_1px_2px_rgba(0,0,0,0.03)] border transition-colors cursor-pointer ${
                        isDropdownOpen
                          ? 'border-[#0051ff]'
                          : 'border-transparent hover:border-[#0051ff]'
                      }`}
                    >
                      <span className="truncate">
                        {assignedVal || 'Click to assign'}
                      </span>
                      {isDropdownOpen ? (
                        <ChevronUp className="w-[11px] h-[11px] text-[#444] shrink-0" />
                      ) : (
                        <ChevronDown className="w-[11px] h-[11px] text-[#444] shrink-0" />
                      )}
                    </button>

                    <button
                      onClick={() =>
                        setMultiGestures((prev) => ({
                          ...prev,
                          [gesture.key]: '',
                        }))
                      }
                      title="Clear assignment"
                      className="multi-action-clear w-[24px] h-[24px] rounded-full bg-white hover:bg-neutral-100 border-[1.5px] border-transparent hover:border-[#0051ff] flex items-center justify-center text-[#777777] hover:text-black shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all cursor-pointer"
                    >
                      <X className="w-[11px] h-[11px] stroke-[1.7]" />
                    </button>

                    {/* CLICK TO ASSIGN KEY DROPDOWN */}
                    <AnimatePresence>
                      {isDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -4, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.96 }}
                          transition={{
                            duration: 0.16,
                            ease: [0.32, 0.72, 0, 1],
                          }}
                          className="absolute top-[30px] left-0 w-[154px] bg-white dark:bg-[#27272a] rounded-[16px] shadow-[0_6px_20px_rgba(0,0,0,0.12)] border border-black/[0.05] dark:border-white/10 overflow-hidden z-50"
                        >
                          {/* Top Search Bar */}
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

                          {/* Accordion Categories */}
                          <div className="max-h-[268px] overflow-y-auto list-accordion-scroll divide-y divide-[#eeeeee] dark:divide-white/10">
                            {basicKeySections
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
                                          initial={{ height: 0, opacity: 0 }}
                                          animate={{ height: 'auto', opacity: 1 }}
                                          exit={{ height: 0, opacity: 0 }}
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
                                                onClick={() => {
                                                  setMultiGestures((prev) => ({
                                                    ...prev,
                                                    [gesture.key]:
                                                      it.isClearIcon ? '' : itemName,
                                                  }));
                                                  setActiveGestureDropdown(null);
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
                </div>
              );
            })}
          </div>

          {/* Tapping Term (ms) Input Pill */}
          <div className="h-[44px] rounded-full border border-[#dedede] bg-transparent pl-[14px] pr-[12px] flex items-center justify-between mb-[10px] shrink-0">
            <span className="text-[11px] text-[#555555] font-normal">
              Tapping term
            </span>
            <div className="flex items-center gap-[6px]">
              <button
                type="button"
                onClick={() => setCalibrationOpen((open) => !open)}
                className={`multi-action-calibrate ${calibrationOpen ? 'multi-action-calibrate-active' : ''} h-[25px] px-[10px] rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                  calibrationOpen
                    ? 'bg-[#0051ff] text-white'
                    : 'bg-white text-[#555555] hover:text-black shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                }`}
              >
                {calibrationOpen ? 'Hide tester' : 'Calibrate'}
              </button>
              <div className="multi-action-term h-[25px] rounded-full bg-white px-[11px] flex items-center gap-[4px] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="200"
                  value={tappingTermMs}
                  onChange={(e) =>
                    setTappingTermMs(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  className="w-[36px] bg-transparent text-right text-[10.5px] text-[#444444] font-medium focus:outline-none"
                />
                <span className="text-[10px] text-[#777777]">ms</span>
              </div>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {calibrationOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="overflow-hidden mb-[12px] shrink-0"
              >
                <div className="multi-action-calibration rounded-[16px] border border-[#dcdcdc] bg-white/80 p-[12px] flex flex-col gap-[8px]">
                  <div className="flex items-center justify-between gap-[6px]">
                    <span className="text-[10.5px] font-semibold text-[#444444]">
                      Timing calibration
                    </span>
                    <div className="flex items-center gap-[4px]">
                      {TAPPING_TERM_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setTappingTermMs(String(preset.ms));
                            showToast(`Tapping term set to ${preset.ms} ms (${preset.label})`);
                          }}
                          className={`calibration-preset ${tappingTermMs === String(preset.ms) ? 'calibration-preset-active' : ''} h-[22px] px-[8px] rounded-full text-[9.5px] font-medium transition-colors cursor-pointer ${
                            tappingTermMs === String(preset.ms)
                              ? 'bg-[#0051ff] text-white'
                              : 'bg-[#f0f0f0] text-[#555555] hover:bg-[#e5e5e5]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    role="status"
                    aria-live="polite"
                    className={`calibration-pad ${isPressingPad ? 'calibration-pad-active' : ''} w-full h-[46px] rounded-[12px] border text-[11px] font-medium transition-all select-none flex items-center justify-center ${
                      isPressingPad
                        ? 'bg-[#0051ff] border-[#0051ff] text-white scale-[0.99]'
                        : 'bg-[#f4f4f5] border-[#dfdfdf] text-[#444444]'
                    }`}
                  >
                    {isPressingPad
                      ? 'Release the key…'
                      : calibrationDeviceConnected
                        ? 'Press and release any key on your macropad'
                        : 'Connect your macropad to calibrate'}
                  </div>

                  {samples.length > 0 && (
                    <div className="flex items-center justify-between gap-[8px] text-[10px] text-[#555555]">
                      <span className="truncate">
                        {calibrationSummary.maxTapDurationMs !== null
                          ? `Tap ${calibrationSummary.maxTapDurationMs}ms`
                          : ''}
                        {calibrationSummary.maxDoubleTapGapMs !== null
                          ? ` · Gap ${calibrationSummary.maxDoubleTapGapMs}ms`
                          : ''}
                        {` → Suggested ${calibrationSummary.recommendedMs}ms`}
                      </span>
                      <div className="flex items-center gap-[6px] shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSamples([]);
                            lastReleaseRef.current = null;
                          }}
                          className="text-[10px] text-[#777777] hover:text-black cursor-pointer"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTappingTermMs(String(calibrationSummary.recommendedMs));
                            showToast(`Applied ${calibrationSummary.recommendedMs} ms tapping term`);
                          }}
                          className="h-[22px] px-[9px] rounded-full bg-[#0051ff] text-white text-[10px] font-medium hover:bg-[#0044d6] cursor-pointer"
                        >
                          Apply {calibrationSummary.recommendedMs}ms
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Dashed Hint Box */}
          <div className="flex-1 min-h-[140px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[24px] py-[18px] flex flex-col justify-center">
            <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
              Hint
            </h4>
            <p className="text-[10.5px] leading-[1.36] text-[#666666] mb-[22px]">
              Assign a key or action to each gesture — tap, double-tap, hold, and tap + hold — then bind the multiaction to a button.
            </p>
            <button
              onClick={() => void openSupportLink('multiActions').then((result) => { if (!result.ok) showToast(result.error || 'Could not open the Multi-Action guide'); })}
              className="text-[10.5px] text-[#5c5c5c] underline underline-offset-2 hover:text-black text-center cursor-pointer"
            >
              Discover more about Multiactions
            </button>
          </div>
        </div>
  );
}
