import React from 'react';
import { motion } from 'motion/react';

export interface SettingsSwitchProps {
  checked: boolean;
  onChange: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  title?: string;
}

export function SettingsSwitch({
  checked,
  onChange,
  disabled = false,
  title,
}: SettingsSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title || 'Setting'}
      aria-disabled={disabled}
      disabled={disabled}
      title={title}
      onClick={(e) => onChange(e)}
      className={`w-[42px] h-[24px] shrink-0 rounded-full p-[3px] flex items-center justify-start transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        checked
          ? 'bg-[#000000] dark:bg-[#3f3f46] enabled:hover:bg-[#0051ff] dark:enabled:hover:bg-[#0051ff]'
          : 'bg-[#b3b3b3] dark:bg-[#52525b] enabled:hover:bg-[#0051ff] dark:enabled:hover:bg-[#0051ff]'
      }`}
    >
      <motion.span
        data-switch-thumb="true"
        initial={false}
        animate={{ x: checked ? 18 : 0 }}
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className="w-[18px] h-[18px] shrink-0 rounded-full bg-white shadow-xs"
      />
    </button>
  );
}

export default SettingsSwitch;
