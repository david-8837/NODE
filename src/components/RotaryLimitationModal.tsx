import React from 'react';

export interface RotaryLimitationModalProps {
  direction: 'cw' | 'ccw';
  reason?: string;
  actionTitle?: string;
  suppressRotaryModal: boolean;
  onToggleSuppress: (suppress: boolean) => void;
  onSwitchToDialPress: () => void;
  onClose: () => void;
}

export function RotaryLimitationModal({
  direction,
  reason,
  actionTitle,
  suppressRotaryModal,
  onToggleSuppress,
  onSwitchToDialPress,
  onClose,
}: RotaryLimitationModalProps) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotary-limitation-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-2xl bg-white dark:bg-[#18181b] p-6 shadow-2xl border border-neutral-200/90 dark:border-white/10 flex flex-col gap-4 text-left animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-[#27272a] border border-neutral-200 dark:border-white/10 flex items-center justify-center text-neutral-800 dark:text-zinc-200 shrink-0">
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3
                id="rotary-limitation-modal-title"
                className="text-[15px] font-semibold text-neutral-900 dark:text-zinc-100 tracking-tight"
              >
                Rotary Dial Limitation
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase bg-neutral-100 dark:bg-[#27272a] text-neutral-600 dark:text-zinc-300 border border-neutral-200 dark:border-white/10">
                Rotary {direction.toUpperCase()}
              </span>
            </div>
            <p className="text-[12px] text-neutral-500 dark:text-zinc-400 mt-0.5 truncate">
              {actionTitle
                ? `Cannot assign "${actionTitle}" to rotation`
                : 'Action cannot be assigned to rotary rotation'}
            </p>
          </div>
        </div>

        {/* Explanation card */}
        <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#222225] border border-neutral-200/80 dark:border-white/10 text-[12px] text-neutral-700 dark:text-zinc-300 leading-relaxed flex flex-col gap-2.5">
          <div>
            <span className="font-semibold text-neutral-900 dark:text-zinc-100 block mb-0.5">
              Why can't this be assigned to rotation?
            </span>
            <p className="text-neutral-600 dark:text-zinc-300">
              {reason ||
                'Turning the rotary dial triggers rapid, instantaneous detent pulses (ideal for Volume, Scrolling, Zoom, or Brush Sizing). Multi-step sequences and Smart Action background scripts cannot run reliably per detent click.'}
            </p>
          </div>
          <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10">
            <span className="font-semibold text-neutral-900 dark:text-zinc-100 block mb-0.5">
              Where can you assign it instead?
            </span>
            <p className="text-neutral-600 dark:text-zinc-300">
              You can assign mouse clicks, Multi-Actions, and key actions to any of the{' '}
              <span className="font-medium text-neutral-900 dark:text-zinc-100">9 Grid Keys</span> or to{' '}
              <span className="font-medium text-neutral-900 dark:text-zinc-100">Dial Press</span> (the center push switch on the rotary knob).
            </p>
          </div>
        </div>

        {/* Setting: Don't show again */}
        <label className="flex items-center gap-2.5 px-1 py-0.5 cursor-pointer select-none text-[12px] text-neutral-600 dark:text-zinc-300 hover:text-neutral-900 dark:hover:text-zinc-100">
          <input
            type="checkbox"
            checked={suppressRotaryModal}
            onChange={(e) => onToggleSuppress(e.target.checked)}
            className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-600 text-black dark:text-[#0051ff] focus:ring-black dark:focus:ring-[#0051ff] cursor-pointer"
          />
          <span>
            Don't show this notification again{' '}
            <span className="text-neutral-400 dark:text-zinc-500 text-[11px]">(show a subtle toast at the bottom instead)</span>
          </span>
        </label>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-white/10">
          <button
            type="button"
            onClick={onSwitchToDialPress}
            className="px-3.5 py-2 rounded-xl text-[12px] font-medium text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            Switch to Dial Press
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-[12px] font-medium bg-black dark:bg-[#0051ff] text-white hover:bg-neutral-800 dark:hover:bg-[#0044d6] transition-colors cursor-pointer shadow-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
