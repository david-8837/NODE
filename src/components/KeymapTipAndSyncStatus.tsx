import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { getEntranceMotionProps, type EntrancePhase } from '../entranceAnimations';

export interface TipEntry {
  dot: number;
  lines: string[];
}

export interface KeymapTipAndSyncStatusProps {
  entrancePhase: EntrancePhase;
  tips: readonly TipEntry[];
  tipIndex: number;
  onNextTip: () => void;
  deviceSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
}

export function KeymapTipAndSyncStatus({
  entrancePhase,
  tips,
  tipIndex,
  onNextTip,
  deviceSyncStatus,
}: KeymapTipAndSyncStatusProps) {
  return (
    <>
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
          onClick={onNextTip}
          aria-label={`Next tip. Current tip: ${tips[tipIndex].lines.join(' ')}`}
          className="flex items-start gap-[10px] cursor-pointer group h-[54px] shrink-0 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0051ff]"
          title="Show next tip"
        >
          <div className="pt-[3px] flex flex-col gap-[5px]">
            {[0, 1, 2].map((dotIdx) => (
              <span
                key={dotIdx}
                className={`w-[4px] h-[4px] rounded-full transition-colors duration-300 ${
                  tips[tipIndex].dot === dotIdx ? 'bg-[#9e9e9e]' : 'bg-[#d0d0d0]'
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
                {tips[tipIndex].lines.map((line, idx) => (
                  <div key={idx}>{line}</div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </button>
      </motion.div>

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
    </>
  );
}
