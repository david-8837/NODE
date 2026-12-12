import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Search } from 'lucide-react';
import { openSupportLink, type InstalledApplication } from '../appSettings';

export interface ActionCreatorSmartTabProps {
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
  showToast: (msg: string) => void;
}

export function ActionCreatorSmartTab({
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
  showToast,
}: ActionCreatorSmartTabProps) {
  const filteredInstalledApplications = React.useMemo(() => {
    const query = smartAppValue.trim().toLocaleLowerCase();
    return installedApplications.filter((application) =>
      application.name.toLocaleLowerCase().includes(query)
    );
  }, [installedApplications, smartAppValue]);

  return (
        <div className="flex-1 flex flex-col">
          {/* 4 Sub-Tab Pills */}
          <div className="grid grid-cols-4 gap-[6px] mb-[10px] shrink-0">
            {(['Text', 'Cmd', 'Web', 'App'] as const).map((sub) => {
              const isSubActive = smartSubTab === sub;
            

  return (
                <button
                  key={sub}
                  onClick={() => {
                    setSmartSubTab(sub);
                    if (sub === 'App') {
                      setSmartAppDropdownOpen(true);
                      if (smartSubTab === 'App') void loadInstalledApplications();
                    } else {
                      setSmartAppDropdownOpen(false);
                    }
                  }}
                  className={`h-[26px] rounded-full text-[10.5px] font-medium border-[1.5px] transition-all cursor-pointer ${
                    isSubActive
                      ? 'bg-[#000000] dark:bg-[#3f3f46] text-white border-[#000000] dark:border-[#3f3f46] hover:border-[#0051ff]'
                      : 'bg-white text-[#444444] border-transparent hover:border-[#0051ff] hover:text-[#0051ff]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {/* Sub-Tab 1: Text */}
            {smartSubTab === 'Text' && (
              <motion.div
                key="smart-text-tab"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                <div className="mb-[14px]">
                  <textarea
                    rows={4}
                    value={smartTextValue}
                    onChange={(e) => setSmartTextValue(e.target.value)}
                    placeholder="Enter text to insert..."
                    className="w-full bg-white rounded-[14px] p-[12px] text-[11px] text-[#333333] placeholder:text-[#999999] border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:outline-none focus:border-[#0051ff] resize-none"
                  />
                </div>

                <div className="flex-1 min-h-[240px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[26px] py-[20px] flex flex-col justify-center">
                  <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
                    Hint
                  </h4>
                  <p className="text-[10.5px] leading-[1.36] text-[#666666] mb-[22px]">
                    Type a text prompt or phrase. Pressing the assigned key instantly types it into your active document.
                  </p>
                  <button
                    onClick={() => void openSupportLink('smartActions').then((result) => { if (!result.ok) showToast(result.error || 'Could not open the Smart Actions guide'); })}
                    className="text-[10.5px] text-[#5c5c5c] underline underline-offset-2 hover:text-black text-center cursor-pointer"
                  >
                    Discover more about Smart Actions
                  </button>
                </div>
              </motion.div>
            )}

            {/* Sub-Tab 2: Cmd */}
            {smartSubTab === 'Cmd' && (
              <motion.div
                key="smart-cmd-tab"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                <div className="mb-[14px]">
                  <input
                    type="text"
                    value={smartCmdValue}
                    onChange={(e) => setSmartCmdValue(e.target.value)}
                    placeholder="e.g. git status"
                    className="w-full h-[36px] bg-white rounded-[12px] px-[12px] text-[11px] font-mono text-[#333333] placeholder:text-[#999999] border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:outline-none focus:border-[#0051ff]"
                  />
                </div>

                <div className="flex-1 min-h-[240px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[26px] py-[20px] flex flex-col justify-center">
                  <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
                    Hint
                  </h4>
                  <p className="text-[10.5px] leading-[1.36] text-[#666666] mb-[22px]">
                    Run terminal commands, scripts, or command-line utilities with one press.
                  </p>
                  <button
                    onClick={() => void openSupportLink('smartActions').then((result) => { if (!result.ok) showToast(result.error || 'Could not open the Smart Actions guide'); })}
                    className="text-[10.5px] text-[#5c5c5c] underline underline-offset-2 hover:text-black text-center cursor-pointer"
                  >
                    Discover more about Smart Actions
                  </button>
                </div>
              </motion.div>
            )}

            {/* Sub-Tab 3: Web */}
            {smartSubTab === 'Web' && (
              <motion.div
                key="smart-web-tab"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                <div className="mb-[14px]">
                  <input
                    type="url"
                    value={smartWebValue}
                    onChange={(e) => setSmartWebValue(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-[36px] bg-white rounded-[12px] px-[12px] text-[11px] text-[#333333] placeholder:text-[#999999] border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.02)] focus:outline-none focus:border-[#0051ff]"
                  />
                </div>

                <div className="flex-1 min-h-[240px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[26px] py-[20px] flex flex-col justify-center">
                  <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
                    Hint
                  </h4>
                  <p className="text-[10.5px] leading-[1.36] text-[#666666] mb-[22px]">
                    Open any website or web dashboard in your default browser instantly.
                  </p>
                  <button
                    onClick={() => void openSupportLink('smartActions').then((result) => { if (!result.ok) showToast(result.error || 'Could not open the Smart Actions guide'); })}
                    className="text-[10.5px] text-[#5c5c5c] underline underline-offset-2 hover:text-black text-center cursor-pointer"
                  >
                    Discover more about Smart Actions
                  </button>
                </div>
              </motion.div>
            )}

            {/* Sub-Tab 4: App */}
            {smartSubTab === 'App' && (
              <motion.div
                key="smart-app-tab"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                <div className="relative mb-[12px] shrink-0">
                  <div className="w-full h-[38px] rounded-[12px] bg-[#e2e2e2] px-[12px] flex items-center justify-between gap-[8px]">
                    <Search className="w-[11px] h-[11px] text-[#9c9c9c] stroke-[1.8] shrink-0" />
                    <input
                      type="text"
                      value={smartAppValue}
                      onFocus={() => {
                        setSmartAppDropdownOpen(true);
                        if (installedApplications.length === 0 && !installedApplicationsLoading) {
                          void loadInstalledApplications();
                        }
                      }}
                      onChange={(e) => {
                        setSmartAppValue(e.target.value);
                        setSelectedSmartApplication(null);
                        setSmartAppDropdownOpen(true);
                      }}
                      placeholder="Search your software..."
                      aria-label="Search installed applications"
                      aria-expanded={smartAppDropdownOpen}
                      aria-controls="installed-app-options"
                      className="w-full bg-transparent text-[10.5px] text-[#333333] placeholder:text-[#9c9c9c] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={smartAppDropdownOpen ? 'Hide installed apps' : 'Show installed apps'}
                      aria-expanded={smartAppDropdownOpen}
                      onClick={() => {
                        const shouldOpen = !smartAppDropdownOpen;
                        setSmartAppDropdownOpen(shouldOpen);
                        if (shouldOpen && !installedApplicationsLoading) {
                          void loadInstalledApplications();
                        }
                      }}
                      className="shrink-0 text-[#555555] hover:text-black cursor-pointer"
                    >
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 12 12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`transition-transform ${smartAppDropdownOpen ? 'rotate-90' : ''}`}
                      >
                        <path d="M4.5 2.5L8 6L4.5 9.5" />
                      </svg>
                    </button>
                  </div>

                  <AnimatePresence>
                    {smartAppDropdownOpen && (
                      <motion.div
                        id="installed-app-options"
                        role="listbox"
                        aria-label="Installed applications"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute top-[42px] left-0 right-0 bg-white rounded-[12px] shadow-[0_6px_18px_rgba(0,0,0,0.1)] border border-black/[0.05] max-h-[150px] overflow-y-auto z-40 py-1"
                      >
                        {installedApplicationsLoading ? (
                          <div role="status" className="px-3 py-2 text-[10.5px] text-[#777]">
                            Scanning installed apps…
                          </div>
                        ) : installedApplicationsError ? (
                          <div className="px-3 py-2 text-[10.5px] text-[#777]">
                            <p>{installedApplicationsError}</p>
                            <button
                              type="button"
                              onClick={() => void loadInstalledApplications()}
                              className="mt-1 text-[#0051ff] hover:underline cursor-pointer"
                            >
                              Try again
                            </button>
                          </div>
                        ) : filteredInstalledApplications.length > 0 ? (
                          filteredInstalledApplications.map((application) => (
                            <button
                              key={application.shortcutPath}
                              type="button"
                              role="option"
                              aria-selected={selectedSmartApplication?.shortcutPath === application.shortcutPath}
                              onClick={() => {
                                setSmartAppValue(application.name);
                                setSelectedSmartApplication(application);
                                setSmartAppDropdownOpen(false);
                              }}
                              className="w-full px-3 py-1.5 text-left text-[10.5px] text-[#444] hover:bg-[#0051ff] hover:text-white transition-colors cursor-pointer"
                            >
                              {application.name}
                            </button>
                          ))
                        ) : smartAppValue.trim() ? (
                          <div className="px-3 py-2 text-[10.5px] text-[#777]">
                            No installed apps match “{smartAppValue.trim()}”.
                          </div>
                        ) : (
                          <div className="px-3 py-2 text-[10.5px] text-[#777]">
                            No apps found in the Start Menu or Desktop. Add an app shortcut, then try again.
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex-1 min-h-[240px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[26px] py-[20px] flex flex-col justify-center">
                  <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
                    Hint
                  </h4>
                  <p className="text-[10.5px] leading-[1.36] text-[#666666] mb-[22px]">
                    Pick an installed app. Pressing the assigned key launches it.
                  </p>
                  <button
                    onClick={() => void openSupportLink('smartActions').then((result) => { if (!result.ok) showToast(result.error || 'Could not open the Smart Actions guide'); })}
                    className="h-[30px] px-[14px] rounded-full bg-[#e2e2e2] hover:bg-[#d8d8d8] text-[10.5px] font-medium text-[#4a4a4a] self-start transition-colors cursor-pointer"
                  >
                    Smart Actions Guide
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
  );
}
