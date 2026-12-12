import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import type { InstalledApplication } from '../appSettings';
import { InfoCircleIcon } from './UiIcons';

export function SettingsInfoTooltip({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`${title} info`}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="text-[#666666] dark:text-[#71717a] hover:text-[#222222] dark:hover:text-[#e4e4e7] transition-colors cursor-pointer inline-flex items-center focus:outline-none"
      >
        <InfoCircleIcon size={11} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
            role="tooltip"
            className="absolute left-0 top-[20px] w-[236px] bg-[#ececec] dark:bg-[#2a2a2e] rounded-[16px] px-[16px] py-[13px] shadow-[0_6px_20px_rgba(0,0,0,0.16)] border border-black/[0.06] dark:border-white/[0.1] text-left z-50 pointer-events-none"
          >
            <div className="text-[12.5px] font-semibold text-[#5e5e5e] dark:text-neutral-100 mb-[5px]">
              {title}
            </div>
            <p className="text-[11px] leading-[1.36] text-[#686868] dark:text-neutral-300">
              {description}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

export function AppRulePicker({
  value,
  recentApps,
  installedApplications,
  onOpen,
  onChange,
}: {
  value: string;
  recentApps: string[];
  installedApplications: InstalledApplication[];
  onOpen?: () => void;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const closeTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isInputFocusedRef = useRef(false);

  const openMenu = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!open) onOpen?.();
    setOpen(true);
  };

  const scheduleClose = () => {
    if (isInputFocusedRef.current || document.activeElement === inputRef.current) {
      return;
    }
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      if (isInputFocusedRef.current || document.activeElement === inputRef.current) return;
      setOpen(false);
    }, 140);
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        isInputFocusedRef.current = false;
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRecent = recentApps.filter((app) =>
    !normalizedQuery || app.toLowerCase().includes(normalizedQuery)
  );
  const filteredInstalled = installedApplications
    .filter((app) => !normalizedQuery || app.name.toLowerCase().includes(normalizedQuery))
    .sort((left, right) => {
      if (!normalizedQuery) return 0;
      const a = left.name.toLowerCase();
      const b = right.name.toLowerCase();
      const rank = (name: string) => {
        if (name === normalizedQuery) return 0;
        if (name.startsWith(normalizedQuery)) return 1;
        if (name.includes(` ${normalizedQuery}`)) return 2;
        return 3;
      };
      const diff = rank(a) - rank(b);
      return diff !== 0 ? diff : a.localeCompare(b);
    })
    .slice(0, 30);

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-w-[125px]"
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        aria-label="Choose app for rule"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!open) onOpen?.();
          setOpen((prev) => !prev);
        }}
        className={`w-full h-[26px] px-[9px] rounded-[8px] bg-white dark:bg-neutral-900 border text-[10px] flex items-center justify-between gap-[5px] transition-colors cursor-pointer focus:outline-none focus-visible:!outline-none ${
          open
            ? 'border-[#0051ff]'
            : 'border-[#d4d4d8] dark:border-neutral-700 hover:border-[#0051ff] dark:hover:border-[#0051ff]'
        }`}
      >
        <span className={`truncate ${value ? 'text-[#333] dark:text-neutral-100' : 'text-[#888] dark:text-neutral-400'}`}>
          {value || 'Pick an app…'}
        </span>
        <ChevronDown
          size={11}
          className={`shrink-0 text-[#666] dark:text-neutral-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0051ff]' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'bottom left' }}
            className="absolute left-0 bottom-[30px] w-[220px] rounded-[12px] bg-white dark:bg-[#1e1e22] border border-[#d4d4d8] dark:border-neutral-700 shadow-[0_8px_22px_rgba(0,0,0,0.14)] p-[6px] z-50"
          >
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => {
                isInputFocusedRef.current = true;
                if (closeTimerRef.current) {
                  window.clearTimeout(closeTimerRef.current);
                  closeTimerRef.current = null;
                }
              }}
              onBlur={() => {
                isInputFocusedRef.current = false;
              }}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  isInputFocusedRef.current = false;
                  setOpen(false);
                  return;
                }
                if (e.key === 'Enter' && query.trim()) {
                  isInputFocusedRef.current = false;
                  onChange(query.trim());
                  setQuery('');
                  setOpen(false);
                }
              }}
              placeholder="Search or type app name…"
              className="w-full h-[26px] px-[8px] mb-[6px] rounded-[7px] bg-[#f4f4f5] dark:bg-neutral-900 border border-[#e4e4e7] dark:border-neutral-700 focus:border-[#0051ff] text-[10px] text-[#333] dark:text-neutral-100 focus:outline-none focus-visible:!outline-none"
            />
            <div className="quiet-menu-scroll max-h-[165px] overflow-y-auto pr-[4px] space-y-[2px]">
              {filteredRecent.length > 0 && (
                <>
                  <div className="px-[6px] py-[2px] text-[9px] font-semibold uppercase tracking-wide text-[#888]">
                    Recent apps
                  </div>
                  {filteredRecent.map((appName) => (
                    <button
                      key={`recent-${appName}`}
                      type="button"
                      onClick={() => {
                        onChange(appName);
                        setQuery('');
                        setOpen(false);
                      }}
                      className={`w-full text-left px-[8px] py-[5px] rounded-[7px] text-[10px] truncate transition-colors cursor-pointer ${
                        value === appName
                          ? 'bg-[#f0f0f2] dark:bg-neutral-800 text-[#18181b] dark:text-white font-semibold hover:bg-[#0051ff] hover:text-white'
                          : 'text-[#333] dark:text-neutral-200 hover:bg-[#0051ff] hover:text-white'
                      }`}
                    >
                      {appName}
                    </button>
                  ))}
                </>
              )}
              {filteredInstalled.length > 0 && (
                <>
                  <div className="px-[6px] py-[2px] text-[9px] font-semibold uppercase tracking-wide text-[#888] mt-[2px]">
                    Installed apps
                  </div>
                  {filteredInstalled.map((app) => (
                    <button
                      key={`inst-${app.shortcutPath || app.name}`}
                      type="button"
                      onClick={() => {
                        onChange(app.name);
                        setQuery('');
                        setOpen(false);
                      }}
                      className={`w-full text-left px-[8px] py-[5px] rounded-[7px] text-[10px] truncate transition-colors cursor-pointer ${
                        value === app.name
                          ? 'bg-[#f0f0f2] dark:bg-neutral-800 text-[#18181b] dark:text-white font-semibold hover:bg-[#0051ff] hover:text-white'
                          : 'text-[#333] dark:text-neutral-200 hover:bg-[#0051ff] hover:text-white'
                      }`}
                    >
                      {app.name}
                    </button>
                  ))}
                </>
              )}
              {filteredRecent.length === 0 && filteredInstalled.length === 0 && (
                <div className="px-[8px] py-[6px] text-[10px] text-[#888]">
                  {query.trim()
                    ? `Press Enter to use "${query.trim()}"`
                    : 'No apps found — type a name above'}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ProfileRuleDropdown({
  value,
  options,
  ariaLabel = 'Target profile for app rule',
  onChange,
}: {
  value: string;
  options: string[];
  ariaLabel?: string;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const openMenu = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  };

  const scheduleClose = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setOpen(false), 110);
  };

  return (
    <div
      className="relative"
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`h-[26px] px-[9px] rounded-[8px] bg-white dark:bg-neutral-900 border text-[10px] text-[#333] dark:text-neutral-100 flex items-center gap-[5px] transition-colors cursor-pointer focus:outline-none focus-visible:!outline-none ${
          open
            ? 'border-[#0051ff]'
            : 'border-[#d4d4d8] dark:border-neutral-700 hover:border-[#0051ff] dark:hover:border-[#0051ff]'
        }`}
      >
        <span className="truncate max-w-[110px]">{value}</span>
        <ChevronDown
          size={11}
          className={`text-[#666] dark:text-neutral-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0051ff]' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && options.length > 0 && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'bottom center' }}
            className="quiet-menu-scroll absolute right-0 bottom-[30px] min-w-[140px] max-h-[160px] overflow-y-auto rounded-[12px] bg-white dark:bg-[#1e1e22] border border-[#d4d4d8] dark:border-neutral-700 shadow-[0_8px_22px_rgba(0,0,0,0.14)] p-[4px] z-50"
          >
            {options.map((name) => {
              const selected = name === value;
              return (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-[9px] py-[6px] rounded-[8px] text-[10.5px] transition-colors cursor-pointer flex items-center justify-between gap-[6px] ${
                    selected
                      ? 'bg-[#f0f0f2] dark:bg-neutral-800 text-[#18181b] dark:text-white font-semibold hover:bg-[#0051ff] hover:text-white'
                      : 'text-[#333] dark:text-neutral-200 hover:bg-[#0051ff] hover:text-white'
                  }`}
                >
                  <span className="truncate">{name}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
