import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { PresetItem, ProfileData } from '../presetLibrary';
import { MAX_LAYERS_PER_PROFILE } from '../profileValidator';

export interface PresetGridProps {
  presetSearch: string;
  setPresetSearch: (search: string) => void;
  presetOs: 'mac' | 'win';
  setPresetOs: (os: 'mac' | 'win') => void;
  filteredPresets: PresetItem[];
  currentProfile: ProfileData;
  onPreviewPreset: (preset: PresetItem) => void;
  onInstallPreset: (preset: PresetItem, autoSwitchOnFocus?: boolean) => void;
  isPresetInstalledInProfile: (profile: ProfileData, presetId: string) => boolean;
  renderAppIcon: (presetId: string) => React.ReactNode;
}

export function PresetGrid({
  presetSearch,
  setPresetSearch,
  presetOs,
  setPresetOs,
  filteredPresets,
  currentProfile,
  onPreviewPreset,
  onInstallPreset,
  isPresetInstalledInProfile,
  renderAppIcon,
}: PresetGridProps) {
  const [autoSwitchOnInstall, setAutoSwitchOnInstall] = useState(false);
  return (
    <>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0051ff] dark:text-[#7da5ff]">
            Build a setup
          </p>
          <h1 className="mt-2 text-[27px] font-semibold text-[#222222] dark:text-[#f4f4f5] tracking-[-0.025em] leading-tight">
            Presets library
          </h1>
          <p className="mt-2 max-w-[540px] text-[14px] leading-[1.5] text-[#626262] dark:text-[#a1a1aa]">
            Browse ready-made key configurations and preview every assignment. Installing adds a new layer to the active profile.
          </p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-black/10 bg-white/70 px-3 py-2 text-[12px] text-[#444444] dark:border-white/10 dark:bg-[#18181b] dark:text-[#d4d4d8]">
            <span>
              Adding to <strong>{currentProfile.name || 'Untitled Profile'}</strong>
            </span>
            <span aria-hidden="true" className="text-[#999999] dark:text-[#71717a]">·</span>
            <span>
              {currentProfile.layers.length} of {MAX_LAYERS_PER_PROFILE} layers used
            </span>
          </p>
          <label className="mt-2 ml-0 sm:ml-3 inline-flex items-center gap-2 rounded-lg border border-black/10 bg-white/70 px-3 py-2 text-[12px] text-[#444444] dark:border-white/10 dark:bg-[#18181b] dark:text-[#d4d4d8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSwitchOnInstall}
              onChange={(e) => setAutoSwitchOnInstall(e.target.checked)}
              className="accent-[#0051ff] h-3.5 w-3.5 cursor-pointer"
            />
            <span>Auto-switch to layer when app focuses</span>
          </label>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
          <label className="flex h-[40px] w-full max-w-[320px] items-center gap-2 rounded-xl border border-black/10 bg-white px-3 shadow-sm dark:border-white/10 dark:bg-[#18181b] sm:w-[260px]">
            <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-[#666666] dark:text-[#a1a1aa] stroke-[2]" />
            <input
              type="text"
              value={presetSearch}
              onChange={(e) => setPresetSearch(e.target.value)}
              aria-label="Search presets"
              placeholder="Search presets"
              autoComplete="off"
              className="h-full w-full bg-transparent text-[14px] text-[#222222] dark:text-[#f4f4f5] placeholder:text-[#737373] dark:placeholder:text-[#a1a1aa] focus:outline-none"
            />
          </label>

          <div className="flex h-[40px] w-full max-w-[320px] overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#18181b] sm:w-[260px]" role="group" aria-label="Filter presets by operating system">
            <button
              onClick={() => setPresetOs('mac')}
              type="button"
              aria-pressed={presetOs === 'mac'}
              className={`flex-1 h-full flex items-center justify-center gap-2 transition-colors cursor-pointer text-[13px] font-medium focus-visible:z-10 ${
                presetOs === 'mac'
                  ? 'bg-[#000000] dark:bg-white text-white dark:text-black'
                  : 'bg-white dark:bg-[#18181b] text-[#555555] dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-[#222226]'
              }`}
            >
              <svg
                width="13"
                height="15"
                viewBox="0 0 14 17"
                fill="currentColor"
              >
                <path d="M11.66 9.03C11.64 6.95 13.36 5.93 13.44 5.88C12.46 4.46 10.95 4.26 10.42 4.2C9.15 4.07 7.92 4.95 7.27 4.95C6.62 4.95 5.63 4.21 4.57 4.23C3.19 4.25 1.91 5.03 1.21 6.26C-0.24 8.77 0.84 12.47 2.24 14.49C2.93 15.49 3.74 16.6 4.82 16.56C5.86 16.52 6.26 15.89 7.51 15.89C8.76 15.89 9.13 16.56 10.21 16.54C11.33 16.52 12.03 15.53 12.71 14.53C13.51 13.37 13.83 12.24 13.85 12.18C13.82 12.17 11.68 11.35 11.66 9.03ZM9.58 2.86C10.15 2.17 10.54 1.21 10.43 0.25C9.6 0.28 8.58 0.8 7.99 1.49C7.47 2.09 7.01 3.07 7.14 4.01C8.06 4.08 8.99 3.55 9.58 2.86Z" />
              </svg>
              <span>macOS</span>
            </button>
            <button
              onClick={() => setPresetOs('win')}
              type="button"
              aria-pressed={presetOs === 'win'}
              className={`flex-1 h-full flex items-center justify-center gap-2 transition-colors cursor-pointer text-[13px] font-medium focus-visible:z-10 ${
                presetOs === 'win'
                  ? 'bg-[#000000] dark:bg-white text-white dark:text-black'
                  : 'bg-white dark:bg-[#18181b] text-[#555555] dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-[#222226]'
              }`}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 12 12"
                fill="currentColor"
              >
                <rect x="0.5" y="0.5" width="4.8" height="4.8" />
                <rect x="6.7" y="0.5" width="4.8" height="4.8" />
                <rect x="0.5" y="6.7" width="4.8" height="4.8" />
                <rect x="6.7" y="6.7" width="4.8" height="4.8" />
              </svg>
              <span>Windows</span>
            </button>
          </div>
        </div>
      </div>

      {filteredPresets.length > 0 ? (
        <div
          data-preset-grid
          className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
        >
        {filteredPresets.map((preset) => {
          const isInstalled = isPresetInstalledInProfile(currentProfile, preset.id);
          const layerLimitReached = currentProfile.layers.length >= MAX_LAYERS_PER_PROFILE;
          const installDisabled = isInstalled || layerLimitReached;
          return (
            <div
              key={preset.id}
              className="bg-[#e3e3e3] dark:bg-[#18181b] dark:border dark:border-white/10 rounded-2xl p-4 flex flex-col justify-between min-h-[190px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
            >
              <div>
                <div className="flex items-center gap-[10px]">
                  {renderAppIcon(preset.id)}
                  <div>
                    <div className="text-[11px] font-medium text-[#666666] dark:text-[#a1a1aa] leading-none mb-1">
                      Layer preset
                    </div>
                    <h2 className="text-[16px] font-semibold text-[#111111] dark:text-[#f4f4f5] leading-tight">
                      {preset.title}
                    </h2>
                  </div>
                </div>

                <p className="mt-3 text-[13px] leading-[1.45] text-[#555555] dark:text-[#a1a1aa] min-h-[38px]">
                  {preset.description}
                </p>

                <div className="mt-2 text-[12px] font-medium text-[#333333] dark:text-[#d4d4d8]">
                  Author: {preset.author}
                </div>
              </div>

              <div className="mt-[10px]">
                {preset.hasPreview ? (
                  <div className="grid grid-cols-2 gap-[8px]">
                    <button
                      type="button"
                      onClick={() => onPreviewPreset(preset)}
                      aria-label={`Preview ${preset.title} preset`}
                      className="min-h-[38px] rounded-full bg-white dark:bg-[#27272a] hover:bg-[#0051ff] hover:text-white text-[13px] font-medium text-[#333333] dark:text-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onInstallPreset(preset, autoSwitchOnInstall)}
                      disabled={installDisabled}
                      aria-label={
                        isInstalled
                          ? `${preset.title} preset already installed on this profile`
                          : layerLimitReached
                            ? `Cannot install ${preset.title}: remove a layer from this profile first`
                            : `Install ${preset.title} preset`
                      }
                      className="min-h-[38px] rounded-full bg-white dark:bg-[#27272a] enabled:hover:bg-[#0051ff] enabled:hover:text-white text-[13px] font-medium text-[#333333] dark:text-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:text-[#999999] dark:disabled:text-[#71717a] disabled:hover:bg-white dark:disabled:hover:bg-[#27272a]"
                    >
                      {isInstalled ? 'Installed' : layerLimitReached ? 'At layer limit' : 'Install'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInstallPreset(preset, autoSwitchOnInstall)}
                    disabled={installDisabled}
                    aria-label={
                      isInstalled
                        ? `${preset.title} preset already installed on this profile`
                        : layerLimitReached
                          ? `Cannot install ${preset.title}: remove a layer from this profile first`
                          : `Install ${preset.title} preset`
                    }
                    className="w-full min-h-[38px] rounded-full bg-white dark:bg-[#27272a] enabled:hover:bg-[#0051ff] enabled:hover:text-white text-[13px] font-medium text-[#333333] dark:text-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:text-[#999999] dark:disabled:text-[#71717a] disabled:hover:bg-white dark:disabled:hover:bg-[#27272a]"
                  >
                    {isInstalled ? 'Installed' : layerLimitReached ? 'At layer limit' : 'Install'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-black/20 bg-white/60 px-6 py-12 text-center dark:border-white/15 dark:bg-[#18181b]/70">
          <h2 className="text-[17px] font-semibold text-[#222222] dark:text-[#f4f4f5]">No presets found</h2>
          <p className="mt-2 text-[13px] text-[#666666] dark:text-[#a1a1aa]">
            {presetSearch.trim()
              ? 'Try a different search term or clear the search.'
              : 'There are no presets for this operating system yet.'}
          </p>
          {presetSearch.trim() && (
            <button
              type="button"
              onClick={() => setPresetSearch('')}
              className="mt-4 min-h-[38px] rounded-full bg-[#111111] px-5 text-[13px] font-medium text-white hover:bg-[#0051ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0051ff]"
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </>
  );
}

export default PresetGrid;
