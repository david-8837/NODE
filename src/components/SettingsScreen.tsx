import React, { useRef, useState, type MutableRefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { runInkBleedThemeTransition } from '../inkBleedTransition';
import type { QmkViaStatus } from '../qmkViaBridge';
import type { AppProfileMappingRule } from '../activeWindow';
import {
  DEFAULT_MULTI_ACTION_CALIBRATION,
  type AppSettingKey,
  type InstalledApplication,
  type MultiActionCalibrationSettings,
  type SettingsCapabilities,
  type SupportLinkKey,
} from '../appSettings';
import { SettingsSwitch } from './SettingsSwitch';
import { CalibrationSettingsCard } from './CalibrationSettingsCard';
import { WarningTriangleIcon } from './UiIcons';
import {
  AppRulePicker,
  ProfileRuleDropdown,
  SettingsInfoTooltip,
} from './SettingsRuleControls';

export interface SettingsScreenProps {
  deviceStatus: QmkViaStatus;
  appVersion: string;
  launchAtStartup: boolean;
  startHiddenInTray?: boolean;
  settingsCapabilities: SettingsCapabilities;
  allowTerminalSmartActions: boolean;
  allowDeviceNotifications: boolean;
  firmwareCheckPending: boolean;
  appUpdateCheckPending?: boolean;
  cheatSheetGlobalHotkeyEnabled?: boolean;
  cheatSheetGlobalHotkey?: string;
  rotaryStepMultiplier?: number;
  rotaryAcceleration?: boolean;
  darkMode?: boolean;
  rgbDimOnScreenLock?: boolean;
  autoSwitchProfile?: boolean;
  appProfileRules?: AppProfileMappingRule[];
  autoSwitchFallbackProfile?: string;
  autoSwitchFallbackLayer?: number;
  profileOptions?: Array<{ name: string; layerCount: number }>;
  recentApps?: string[];
  installedApplications?: InstalledApplication[];
  loadInstalledApplications?: () => Promise<unknown>;
  lastDetectedAppName?: string;
  firmwareAutoFlashPending?: boolean;
  multiActionCalibration?: MultiActionCalibrationSettings;
  calibrationEventHandlerRef?: MutableRefObject<
    ((slotId: string, pressed: boolean) => void) | null
  >;
  handleAppSettingChange: (
    key: AppSettingKey,
    value: boolean | string | number | AppProfileMappingRule[] | MultiActionCalibrationSettings
  ) => Promise<void> | void;
  handleToggleCheatSheet?: () => void;
  handleOpenSupportLink: (key: SupportLinkKey, label: string) => Promise<void> | void;
  handleCheckFirmwareUpdate: () => Promise<void> | void;
  handleOneClickFirmwareUpdate?: () => Promise<void> | void;
  handleCheckAppUpdate?: () => Promise<void> | void;
  handleResetLocalConfig: () => void;
  handleAdvanceFlash: () => Promise<void> | void;
}

export function SettingsScreen({
  deviceStatus,
  appVersion,
  launchAtStartup,
  startHiddenInTray = false,
  settingsCapabilities,
  allowTerminalSmartActions,
  allowDeviceNotifications,
  firmwareCheckPending,
  appUpdateCheckPending = false,
  cheatSheetGlobalHotkeyEnabled = true,
  cheatSheetGlobalHotkey = 'Ctrl+Alt+M',
  rotaryStepMultiplier = 1,
  rotaryAcceleration = true,
  darkMode = false,
  rgbDimOnScreenLock = true,
  autoSwitchProfile = false,
  appProfileRules = [],
  autoSwitchFallbackProfile = '',
  autoSwitchFallbackLayer = -1,
  profileOptions = [],
  recentApps = [],
  installedApplications = [],
  loadInstalledApplications,
  lastDetectedAppName,
  firmwareAutoFlashPending = false,
  multiActionCalibration = DEFAULT_MULTI_ACTION_CALIBRATION,
  calibrationEventHandlerRef: externalCalibrationHandlerRef,
  handleAppSettingChange,
  handleToggleCheatSheet,
  handleOpenSupportLink,
  handleCheckFirmwareUpdate,
  handleOneClickFirmwareUpdate,
  handleCheckAppUpdate,
  handleResetLocalConfig,
  handleAdvanceFlash,
}: SettingsScreenProps) {
  const [newRuleProcess, setNewRuleProcess] = useState('');
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleProfile, setNewRuleProfile] = useState('');
  const [newRuleLayer, setNewRuleLayer] = useState<string>('keep');
  const fallbackCalibrationHandlerRef = useRef<((slotId: string, pressed: boolean) => void) | null>(null);
  const calibrationEventHandlerRef = externalCalibrationHandlerRef ?? fallbackCalibrationHandlerRef;
  const [rulesDrawerOverflowVisible, setRulesDrawerOverflowVisible] = useState(autoSwitchProfile);

  const profileNames = profileOptions.map((p) => p.name);
  const effectiveRuleProfile = newRuleProfile || profileNames[0] || '';
  const selectedProfileMeta = profileOptions.find((p) => p.name === effectiveRuleProfile);
  const layerOptions = [
    { value: 'keep', label: 'Any layer' },
    ...Array.from({ length: selectedProfileMeta?.layerCount ?? 4 }, (_, idx) => ({
      value: String(idx),
      label: `Layer ${idx + 1}`,
    })),
  ];
  const selectedLayerLabel =
    layerOptions.find((opt) => opt.value === newRuleLayer)?.label ?? 'Any layer';

  const handleAddAppRule = () => {
    const proc = newRuleProcess.trim();
    const title = newRuleTitle.trim();
    if ((!proc && !title) || !effectiveRuleProfile) return;
    const parsedLayer = newRuleLayer === 'keep' ? undefined : Number(newRuleLayer);
    const nextRules: AppProfileMappingRule[] = [
      ...appProfileRules,
      {
        id: `app-rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        processPattern: proc,
        ...(title ? { titlePattern: title } : {}),
        targetProfileName: effectiveRuleProfile,
        ...(typeof parsedLayer === 'number' && !Number.isNaN(parsedLayer)
          ? { targetLayerIndex: parsedLayer }
          : {}),
        enabled: true,
      },
    ];
    void handleAppSettingChange('appProfileRules', nextRules);
    setNewRuleProcess('');
    setNewRuleTitle('');
    setNewRuleLayer('keep');
  };

  const handleToggleDarkMode = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextDark = !darkMode;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    runInkBleedThemeTransition(x, y, () => {
      document.documentElement.classList.toggle('dark', nextDark);
      document.body.classList.toggle('dark', nextDark);
      document.body.style.backgroundColor = nextDark ? '#121214' : '#efefef';
      void handleAppSettingChange('darkMode', nextDark);
    });
  };

  return (
    <motion.main
      key="settings-screen"
      initial={{ opacity: 0, scale: 0.985, filter: 'blur(4px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 1.01, filter: 'blur(4px)' }}
      transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
      className="settings-screen flex-1 flex flex-col justify-between items-center w-full px-4 overflow-y-auto bg-[#efefef] dark:bg-[#121214] transition-colors duration-200"
    >
      <div className="flex-1 flex items-start justify-center w-full">
        <div className="w-full max-w-[1000px] mt-3 mb-6">
          <header className="mb-4">
            <h1 className="text-[27px] font-semibold tracking-[-0.025em] text-[#222222] dark:text-[#f4f4f5]">Settings</h1>
            <p className="mt-1 text-[14px] leading-[1.5] text-[#626262] dark:text-[#a1a1aa]">Manage the app, device behavior, updates, and support.</p>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="flex flex-col gap-[12px]">
            <div className="bg-[#e3e3e3] dark:bg-[#18181b] dark:border dark:border-white/10 rounded-[16px] px-[16px] py-[14px]">
              <h2 className="text-[13.5px] font-medium text-[#4a4a4a] dark:text-[#f4f4f5] mb-[8px]">
                Information
              </h2>
              <div className="divide-y divide-[#dadada] dark:divide-neutral-800 text-[10.5px]">
                <div className="py-[7px] flex items-center justify-between">
                  <span className="text-[#585858] dark:text-[#a1a1aa]">Device status:</span>
                  <span className="text-[#444444] dark:text-[#e4e4e7] font-medium">
                    {deviceStatus.state === 'connected'
                      ? deviceStatus.device || 'Grid Macro 1'
                      : deviceStatus.state === 'connecting'
                        ? 'Connecting…'
                        : deviceStatus.state === 'searching'
                          ? 'Searching…'
                          : 'Not connected'}
                  </span>
                </div>
                <div className="py-[7px] flex items-center justify-between">
                  <span className="text-[#585858]">Firmware version:</span>
                  <span className="text-[#444444] font-medium tabular-nums">
                    {deviceStatus.state === 'connected' ? deviceStatus.fw || 'Unknown' : '—'}
                  </span>
                </div>
                <div className="pt-[7px] pb-[2px] flex items-center justify-between">
                  <span className="text-[#585858]">Input app version:</span>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[#444444] font-medium tabular-nums">
                      {appVersion}
                    </span>
                    {handleCheckAppUpdate && (
                      <button
                        type="button"
                        onClick={() => void handleCheckAppUpdate()}
                        disabled={appUpdateCheckPending}
                        data-settings-hover="blue"
                        title="Check GitHub for application updates"
                        className="px-[8px] py-[2px] rounded-full bg-white hover:bg-[#0051ff] text-[9.5px] font-medium text-[#444444] hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {appUpdateCheckPending ? 'Checking…' : 'Check update'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Startup & Tray */}
            <div className="bg-[#e3e3e3] dark:bg-[#18181b] dark:border dark:border-white/10 rounded-[16px] px-[16px] py-[14px]">
              <h2 className="text-[13.5px] font-medium text-[#4a4a4a] dark:text-[#f4f4f5] mb-[8px]">
                Startup &amp; Tray
              </h2>
              <div className="divide-y divide-[#dadada] dark:divide-neutral-800 text-[10.5px]">
                <div className="py-[9px] flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-[1px] flex-1 min-w-0 pr-2">
                    <span className="text-[#333333] dark:text-[#f4f4f5] font-medium text-[11px]">Start at login</span>
                    <span className="text-[#666666] dark:text-[#a1a1aa] text-[10px] leading-tight">
                      Automatically start NØDE Studio when you log in
                    </span>
                  </div>
                  <SettingsSwitch
                    checked={launchAtStartup}
                    disabled={!settingsCapabilities.launchAtStartup}
                    title={settingsCapabilities.launchAtStartup
                      ? 'Automatically start NØDE Studio when you log in'
                      : 'Available only in the installed desktop app'}
                    onChange={() => {
                      const nextLaunch = !launchAtStartup;
                      void handleAppSettingChange('launchAtStartup', nextLaunch);
                      if (!nextLaunch && startHiddenInTray) {
                        void handleAppSettingChange('startHiddenInTray', false);
                      }
                    }}
                  />
                </div>

                <div
                  className={`py-[9px] flex items-center justify-between gap-4 transition-opacity duration-200 ${
                    !launchAtStartup ? 'opacity-40' : 'opacity-100'
                  }`}
                >
                  <div className="flex flex-col gap-[1px] flex-1 min-w-0 pr-2">
                    <span
                      className={`font-medium text-[11px] ${
                        !launchAtStartup ? 'text-[#888888] dark:text-[#71717a]' : 'text-[#333333] dark:text-[#f4f4f5]'
                      }`}
                    >
                      Start hidden in the tray
                    </span>
                    <span className="text-[#666666] dark:text-[#a1a1aa] text-[10px] leading-tight">
                      Every time NØDE Studio starts, it runs in the background with its window hidden. Click the tray icon or open NØDE Studio again to show it.
                    </span>
                  </div>
                  <SettingsSwitch
                    checked={Boolean(launchAtStartup && startHiddenInTray)}
                    disabled={!launchAtStartup || !settingsCapabilities.launchAtStartup}
                    title={
                      !launchAtStartup
                        ? 'Enable "Start at login" first to configure hidden startup'
                        : 'Launch with main window hidden in the background system tray'
                    }
                    onChange={() => {
                      if (!launchAtStartup) return;
                      void handleAppSettingChange('startHiddenInTray', !startHiddenInTray);
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#e3e3e3] dark:bg-[#18181b] dark:border dark:border-white/10 rounded-[16px] px-[16px] py-[14px]">
              <h2 className="text-[13.5px] font-medium text-[#4a4a4a] dark:text-[#f4f4f5] mb-[8px]">
                App settings
              </h2>
              <div className="divide-y divide-[#dadada] dark:divide-neutral-800 text-[10.5px]">
                <div className="py-[8px] flex items-center justify-between">
                  <span className="text-[#585858] flex items-center gap-[5px]">
                    <span>Allow terminal commands via Smart Actions</span>
                    <SettingsInfoTooltip
                      title="Allow terminal commands"
                      description="Terminal commands run on this computer. Enable only for trusted Smart Actions."
                    />
                  </span>
                  <SettingsSwitch
                    checked={allowTerminalSmartActions}
                    title="Terminal commands run on this computer. Enable only for trusted Smart Actions."
                    onChange={() => void handleAppSettingChange('allowTerminalSmartActions', !allowTerminalSmartActions)}
                  />
                </div>
                <div className="pt-[8px] pb-[2px] flex items-center justify-between">
                  <span className="text-[#585858]">
                    Notify on device connect/disconnect
                  </span>
                  <SettingsSwitch
                    checked={allowDeviceNotifications}
                    title="Shows a system notification when the device connects or disconnects."
                    onChange={() => void handleAppSettingChange('allowDeviceNotifications', !allowDeviceNotifications)}
                  />
                </div>
                <div className="pt-[8px] pb-[2px] flex items-center justify-between">
                  <span className="text-[#585858] flex items-center gap-[5px]">
                    <span>Dynamic rotary acceleration</span>
                    <SettingsInfoTooltip
                      title="Dynamic rotary acceleration"
                      description="Rotate slowly for single-step precision (1% volume / single frame); spin rapidly for accelerated jumps (5–10%)."
                    />
                  </span>
                  <SettingsSwitch
                    checked={rotaryAcceleration}
                    title="Rotate slowly for single-step precision (1% volume / single frame); spin rapidly for dynamic accelerated jumps (5–10%)."
                    onChange={() => void handleAppSettingChange('rotaryAcceleration', !rotaryAcceleration)}
                  />
                </div>
                <div className="pt-[8px] pb-[2px] flex items-center justify-between">
                  <span className="text-[#585858] dark:text-[#a1a1aa] flex items-center gap-[5px]">
                    <span>Full OLED stealth dark mode</span>
                    <SettingsInfoTooltip
                      title="Full OLED stealth dark mode"
                      description="Switches canvas and studio interface to deep matte black (#121214 / #18181b) matching the macropad."
                    />
                  </span>
                  <SettingsSwitch
                    checked={darkMode}
                    title="Switches canvas and studio interface to deep matte black (#121214 / #18181b) matching the macropad."
                    onChange={handleToggleDarkMode}
                  />
                </div>
                <div className="pt-[8px] pb-[2px] flex items-center justify-between">
                  <span className="text-[#585858] dark:text-[#a1a1aa]">
                    Dim RGB on screen lock / sleep
                  </span>
                  <SettingsSwitch
                    checked={rgbDimOnScreenLock}
                    title="Turns off the macropad LED when Windows locks or sleeps, and wakes it on unlock or key press."
                    onChange={() => void handleAppSettingChange('rgbDimOnScreenLock', !rgbDimOnScreenLock)}
                  />
                </div>
                <div className="pt-[8px] pb-[2px]">
                  <div className="flex items-center justify-between gap-[8px]">
                    <span className="text-[#585858] dark:text-[#a1a1aa] flex items-center gap-[5px]">
                      <span>Auto-switch profile by active app</span>
                      <SettingsInfoTooltip
                        title="Auto-switch profile by active app"
                        description="Automatically switches your Grid Macro 1 profile when you focus a matching app in the Windows desktop app."
                      />
                    </span>
                    <SettingsSwitch
                      checked={autoSwitchProfile}
                      disabled={settingsCapabilities.autoSwitchProfile === false}
                      title={
                        settingsCapabilities.autoSwitchProfile === false
                          ? 'Active window tracking is available in the Windows desktop app.'
                          : 'Automatically switches your Grid Macro 1 profile when you focus a matching app.'
                      }
                      onChange={() => void handleAppSettingChange('autoSwitchProfile', !autoSwitchProfile)}
                    />
                  </div>
                  <AnimatePresence initial={false}>
                    {autoSwitchProfile && (
                      <motion.div
                        key="app-profile-rules-drawer"
                        initial={{ opacity: 0, height: 0, y: -4 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -4 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        onAnimationStart={() => setRulesDrawerOverflowVisible(false)}
                        onAnimationComplete={() => {
                          if (autoSwitchProfile) setRulesDrawerOverflowVisible(true);
                        }}
                        className={rulesDrawerOverflowVisible ? 'overflow-visible' : 'overflow-hidden'}
                      >
                        <div className="mt-[8px] pt-[8px] pb-[4px] px-[2px] border-t border-[#e0e0e0] dark:border-neutral-800 space-y-[6px]">
                      <div className="flex items-center justify-between gap-[6px] text-[9.5px] text-[#6b6b6b] dark:text-neutral-400">
                        <span>Matches profile names automatically, plus custom rules below.</span>
                        {lastDetectedAppName && (
                          <button
                            type="button"
                            onClick={() => setNewRuleProcess(lastDetectedAppName)}
                            className="px-2 py-0.5 rounded-full bg-white dark:bg-neutral-800 border border-[#d4d4d8] dark:border-neutral-700 text-[#333] dark:text-neutral-200 hover:border-black/40 cursor-pointer shrink-0"
                            title={`Fill process with ${lastDetectedAppName}`}
                          >
                            Use {lastDetectedAppName}
                          </button>
                        )}
                      </div>
                      {appProfileRules.map((rule) => (
                        <div
                          key={rule.id}
                          className="flex items-center justify-between gap-[6px] px-[8px] py-[5px] rounded-[10px] bg-white/80 dark:bg-neutral-900/80 border border-[#e0e0e0] dark:border-neutral-800 text-[10px]"
                        >
                          <div className="min-w-0 flex-1 truncate text-[#333] dark:text-neutral-200">
                            <span className="font-medium">{rule.processPattern || '*'}</span>
                            {rule.titlePattern ? <span className="text-[#777] dark:text-neutral-400"> ({rule.titlePattern})</span> : null}
                            <span className="mx-[4px] text-[#888]">→</span>
                            <span className="font-medium">{rule.targetProfileName}</span>
                            {typeof rule.targetLayerIndex === 'number' && (
                              <span className="text-[#0051ff] dark:text-blue-400 font-medium">
                                {' '}· L{rule.targetLayerIndex + 1}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-[6px] shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                void handleAppSettingChange(
                                  'appProfileRules',
                                  appProfileRules.map((r) =>
                                    r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                                  )
                                )
                              }
                              className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer ${
                                rule.enabled
                                  ? 'bg-[#e0edff] text-[#0051ff] dark:bg-blue-950/60 dark:text-blue-300'
                                  : 'bg-[#eee] text-[#777] dark:bg-neutral-800 dark:text-neutral-500'
                              }`}
                            >
                              {rule.enabled ? 'On' : 'Off'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete rule ${rule.processPattern || rule.titlePattern || rule.targetProfileName}`}
                              onClick={() =>
                                void handleAppSettingChange(
                                  'appProfileRules',
                                  appProfileRules.filter((r) => r.id !== rule.id)
                                )
                              }
                              className="text-[#888] hover:text-red-600 cursor-pointer px-1"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="flex flex-wrap items-center gap-[5px]">
                        <AppRulePicker
                          value={newRuleProcess}
                          recentApps={recentApps}
                          installedApplications={installedApplications}
                          onOpen={() => {
                            if (installedApplications.length === 0) {
                              void loadInstalledApplications?.();
                            }
                          }}
                          onChange={setNewRuleProcess}
                        />
                        <ProfileRuleDropdown
                          value={effectiveRuleProfile}
                          options={profileNames}
                          onChange={(next) => {
                            setNewRuleProfile(next);
                            setNewRuleLayer('keep');
                          }}
                        />
                        <ProfileRuleDropdown
                          value={selectedLayerLabel}
                          options={layerOptions.map((o) => o.label)}
                          onChange={(label) => {
                            const found = layerOptions.find((o) => o.label === label);
                            setNewRuleLayer(found?.value ?? 'keep');
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleAddAppRule}
                          disabled={(!newRuleProcess.trim() && !newRuleTitle.trim()) || !effectiveRuleProfile}
                          className="h-[26px] px-[10px] rounded-[8px] bg-[#18181b] dark:bg-white text-white dark:text-black enabled:hover:bg-[#0051ff] enabled:hover:text-white dark:enabled:hover:bg-[#0051ff] dark:enabled:hover:text-white text-[10px] font-medium transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-default"
                        >
                          Add
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-[6px] pt-[4px] border-t border-[#e5e5e5] dark:border-neutral-800">
                        <span className="text-[9.5px] text-[#6b6b6b] dark:text-neutral-400">
                          When no app matches:
                        </span>
                        <div className="flex items-center gap-[5px]">
                          <ProfileRuleDropdown
                            ariaLabel="Fallback profile when no app matches"
                            value={autoSwitchFallbackProfile || 'Keep current'}
                            options={['Keep current', ...profileNames]}
                            onChange={(next) => {
                              const nextProfile = next === 'Keep current' ? '' : next;
                              void handleAppSettingChange('autoSwitchFallbackProfile', nextProfile);
                              if (!nextProfile) {
                                void handleAppSettingChange('autoSwitchFallbackLayer', -1);
                              }
                            }}
                          />
                          {autoSwitchFallbackProfile && (
                            <ProfileRuleDropdown
                              ariaLabel="Fallback layer when no app matches"
                              value={
                                autoSwitchFallbackLayer >= 0
                                  ? `Layer ${autoSwitchFallbackLayer + 1}`
                                  : 'Any layer'
                              }
                              options={[
                                'Any layer',
                                ...Array.from(
                                  {
                                    length:
                                      profileOptions.find((p) => p.name === autoSwitchFallbackProfile)
                                        ?.layerCount ?? 4,
                                  },
                                  (_, idx) => `Layer ${idx + 1}`
                                ),
                              ]}
                              onChange={(label) => {
                                const parsed =
                                  label === 'Any layer'
                                    ? -1
                                    : Number(label.replace('Layer ', '')) - 1;
                                void handleAppSettingChange(
                                  'autoSwitchFallbackLayer',
                                  Number.isNaN(parsed) ? -1 : parsed
                                );
                              }}
                            />
                          )}
                        </div>
                      </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-[12px]">
            <div className="bg-[#e3e3e3] dark:bg-[#18181b] dark:border dark:border-white/10 rounded-[16px] px-[16px] py-[14px]">
              <h2 className="text-[13.5px] font-medium text-[#4a4a4a] dark:text-[#f4f4f5] mb-[12px]">
                Support
              </h2>
              <div className="space-y-[7px]">
                {([
                  { key: 'help', label: 'Help & Documentation' },
                  { key: 'contact', label: 'Contact support' },
                  { key: 'feedback', label: 'Give feedback' },
                  { key: 'releaseNotes', label: 'Release notes' },
                ] as const).map(({ key, label }) => (
                  <button
                    type="button"
                    key={label}
                    onClick={() => void handleOpenSupportLink(key, label)}
                    data-settings-hover="blue"
                    className="w-full h-[27px] rounded-full bg-white dark:bg-[#27272a] hover:bg-[#0051ff] dark:hover:bg-[#0051ff] text-[10.5px] font-medium text-[#444444] dark:text-neutral-200 hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#f2e4c6] dark:bg-[#18181b] dark:border dark:border-amber-500/30 rounded-[16px] px-[16px] py-[14px]">
              <div className="flex items-center gap-[7px] text-[#e09100] dark:text-amber-400 text-[13.5px] font-medium mb-[12px]">
                <WarningTriangleIcon color="#e09100" />
                <span>Device update</span>
              </div>
              <div className="space-y-[7px]">
                <button
                  type="button"
                  onClick={() => void handleCheckFirmwareUpdate()}
                  disabled={firmwareCheckPending || firmwareAutoFlashPending}
                  data-settings-hover="blue"
                  title="Checks the published firmware release feed; it does not flash the device"
                  className="w-full h-[27px] rounded-full bg-white dark:bg-[#222225] hover:bg-[#0051ff] dark:hover:bg-[#0051ff] disabled:opacity-50 text-[10.5px] font-medium text-[#444444] dark:text-neutral-200 hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer disabled:cursor-wait"
                >
                  {firmwareCheckPending ? 'Checking firmware…' : 'Check firmware update'}
                </button>
                {handleOneClickFirmwareUpdate && (
                  <button
                    type="button"
                    onClick={() => void handleOneClickFirmwareUpdate()}
                    disabled={firmwareAutoFlashPending || firmwareCheckPending}
                    data-settings-hover="blue"
                    title="Downloads the latest firmware .uf2 from GitHub, enters RP2040 BOOTSEL mode, and flashes automatically"
                    className="w-full h-[27px] rounded-full bg-white dark:bg-[#222225] hover:bg-[#0051ff] dark:hover:bg-[#0051ff] disabled:opacity-50 text-[10.5px] font-medium text-[#444444] dark:text-neutral-200 hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer disabled:cursor-wait"
                  >
                    {firmwareAutoFlashPending ? 'Flashing firmware…' : 'One-click firmware update'}
                  </button>
                )}
              </div>
            </div>

            <div className="bg-[#efc8c8] dark:bg-[#18181b] dark:border dark:border-red-500/30 rounded-[16px] px-[16px] py-[14px]">
              <div className="flex items-center gap-[7px] text-[#e01b24] dark:text-red-400 text-[13.5px] font-medium mb-[12px]">
                <WarningTriangleIcon color="#e01b24" />
                <span>Danger zone</span>
              </div>
              <div className="space-y-[7px]">
                <button
                  type="button"
                  onClick={handleResetLocalConfig}
                  data-settings-hover="blue"
                  className="w-full h-[27px] rounded-full bg-white dark:bg-[#222225] hover:bg-[#0051ff] dark:hover:bg-[#0051ff] text-[10.5px] font-medium text-[#444444] dark:text-neutral-200 hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer"
                >
                  Reset local config
                </button>
                <button
                  type="button"
                  onClick={() => void handleAdvanceFlash()}
                  data-settings-hover="blue"
                  title="Copies a validated RP2040 UF2 to an already-mounted RPI-RP2 BOOTSEL drive in the desktop app"
                  className="w-full h-[27px] rounded-full bg-white dark:bg-[#222225] hover:bg-[#0051ff] dark:hover:bg-[#0051ff] text-[10.5px] font-medium text-[#444444] dark:text-neutral-200 hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer"
                >
                  Advance flash
                </button>
              </div>
            </div>

            <CalibrationSettingsCard
              calibration={multiActionCalibration}
              deviceConnected={deviceStatus.state === 'connected'}
              deviceName={deviceStatus.device}
              deviceActiveLayer={deviceStatus.deviceActiveLayer ?? 0}
              calibrationEventHandlerRef={calibrationEventHandlerRef}
              onChange={(next) => void handleAppSettingChange('multiActionCalibration', next)}
            />
          </div>
        </div>
        </div>
      </div>

      <footer className="pb-[18px] text-[9.5px] text-[#555555] text-center">
        © 2026 NODE studio
      </footer>
    </motion.main>
  );
}

export default SettingsScreen;
