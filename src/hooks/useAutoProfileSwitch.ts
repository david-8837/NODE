import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  matchProfileForApplication,
  type ActiveWindowInfo,
  type AppProfileMappingRule,
} from '../activeWindow';
import type { ProfileData } from '../presetLibrary';

export interface UseAutoProfileSwitchOptions {
  autoSwitchProfile: boolean;
  appProfileRules: AppProfileMappingRule[];
  autoSwitchFallbackProfile?: string;
  autoSwitchFallbackLayer?: number;
  profiles: ProfileData[];
  activeProfileIndexRef: MutableRefObject<number>;
  activeLayerIndex?: number;
  deviceConnected: boolean;
  selectProfileInApp: (profileIndex: number, layerCount: number) => void;
  requestHardwareProfile: (profileIndex: number) => Promise<boolean> | Promise<void> | void;
  requestHardwareLayer: (layerIndex: number) => Promise<boolean> | Promise<void> | void;
  showToast: (message: string) => void;
}

function isOwnWindow(info: ActiveWindowInfo): boolean {
  const proc = (info.processName || '').toLowerCase();
  const title = (info.title || '').toLowerCase();
  return proc.includes('node studio') || proc.includes('electron') || title.includes('node studio');
}

export function useAutoProfileSwitch({
  autoSwitchProfile,
  appProfileRules,
  autoSwitchFallbackProfile = '',
  autoSwitchFallbackLayer = -1,
  profiles,
  activeProfileIndexRef,
  activeLayerIndex = 0,
  deviceConnected,
  selectProfileInApp,
  requestHardwareProfile,
  requestHardwareLayer,
  showToast,
}: UseAutoProfileSwitchOptions) {
  const [lastDetectedWindow, setLastDetectedWindow] = useState<ActiveWindowInfo | null>(null);
  const [recentApps, setRecentApps] = useState<string[]>([]);
  const lastWindowSignatureRef = useRef<string>('');

  const profilesRef = useRef(profiles);
  profilesRef.current = profiles;
  const rulesRef = useRef(appProfileRules);
  rulesRef.current = appProfileRules;
  const fallbackProfileRef = useRef(autoSwitchFallbackProfile);
  fallbackProfileRef.current = autoSwitchFallbackProfile;
  const fallbackLayerRef = useRef(autoSwitchFallbackLayer);
  fallbackLayerRef.current = autoSwitchFallbackLayer;
  const activeLayerRef = useRef(activeLayerIndex);
  activeLayerRef.current = activeLayerIndex;
  const connectedRef = useRef(deviceConnected);
  connectedRef.current = deviceConnected;
  const selectProfileRef = useRef(selectProfileInApp);
  selectProfileRef.current = selectProfileInApp;
  const requestHardwareProfileRef = useRef(requestHardwareProfile);
  requestHardwareProfileRef.current = requestHardwareProfile;
  const requestHardwareLayerRef = useRef(requestHardwareLayer);
  requestHardwareLayerRef.current = requestHardwareLayer;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  useEffect(() => {
    const unsubscribe = window.electronAPI?.onActiveWindowChanged?.((windowInfo) => {
      if (!windowInfo || isOwnWindow(windowInfo)) return;

      setLastDetectedWindow(windowInfo);
      if (windowInfo.processName) {
        setRecentApps((prev) =>
          prev.includes(windowInfo.processName)
            ? prev
            : [windowInfo.processName, ...prev].slice(0, 10)
        );
      }
      if (!autoSwitchProfile) return;

      const signature = `${(windowInfo.processName || '').toLowerCase()}|${(windowInfo.title || '').toLowerCase()}`;
      if (signature === lastWindowSignatureRef.current) return;
      lastWindowSignatureRef.current = signature;

      let matched = matchProfileForApplication(
        windowInfo,
        profilesRef.current,
        rulesRef.current
      );

      let isFallback = false;
      if (!matched && fallbackProfileRef.current) {
        const fbName = fallbackProfileRef.current.toLowerCase();
        const fbIdx = profilesRef.current.findIndex(
          (p) => (p?.name || '').toLowerCase() === fbName
        );
        if (fbIdx !== -1) {
          isFallback = true;
          matched = {
            profileIndex: fbIdx,
            profile: profilesRef.current[fbIdx],
            ...(fallbackLayerRef.current >= 0
              ? { targetLayerIndex: fallbackLayerRef.current }
              : {}),
            matchType: 'custom_rule',
          };
        }
      }

      if (!matched) return;

      const profileChanged = matched.profileIndex !== activeProfileIndexRef.current;
      const targetLayer =
        typeof matched.targetLayerIndex === 'number'
          ? Math.max(0, Math.min(matched.profile.layers.length - 1, matched.targetLayerIndex))
          : null;
      const layerChanged = targetLayer !== null && targetLayer !== activeLayerRef.current;

      if (!profileChanged && !layerChanged) return;

      if (profileChanged) {
        selectProfileRef.current(matched.profileIndex, matched.profile.layers.length);
        if (connectedRef.current) {
          void requestHardwareProfileRef.current(matched.profileIndex);
        }
      }
      if (targetLayer !== null && (layerChanged || profileChanged)) {
        void requestHardwareLayerRef.current(targetLayer);
      }

      const profileLabel = matched.profile.name || `Profile ${matched.profileIndex + 1}`;
      const layerSuffix = targetLayer !== null ? ` · Layer ${targetLayer + 1}` : '';
      showToastRef.current(
        isFallback
          ? `Fallback to ${profileLabel}${layerSuffix}`
          : `Auto-switched to ${profileLabel}${layerSuffix} (${windowInfo.processName})`
      );
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [autoSwitchProfile, activeProfileIndexRef]);

  return { lastDetectedWindow, recentApps };
}
