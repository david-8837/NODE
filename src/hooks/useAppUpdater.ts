import { useEffect, useRef, useState } from 'react';
import {
  createAppSettingsTools,
  type UpdateCheckResult,
  type UpdateDownloadProgress,
} from '../appSettings';
import type { UpdateDownloadStatus } from '../components/UpdateNotificationPopup';

/**
 * Manages in-app update checks, silent background polling, and installer downloads.
 */
export function useAppUpdater(showToast: (message: string) => void) {
  const [appUpdateCheckPending, setAppUpdateCheckPending] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<UpdateCheckResult | null>(null);
  const dismissedUpdateVersionRef = useRef<string | null>(null);
  const [updateDownloadStatus, setUpdateDownloadStatus] = useState<UpdateDownloadStatus>('idle');
  const [updateDownloadProgress, setUpdateDownloadProgress] = useState<UpdateDownloadProgress | null>(null);
  const [updateDownloadError, setUpdateDownloadError] = useState<string | null>(null);

  const handleCheckAppUpdate = async () => {
    setAppUpdateCheckPending(true);
    try {
      const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
      const result = await tools.checkForUpdates?.();
      if (!result) {
        showToast('App update checking is only available in the desktop application.');
        return;
      }
      if (!result.ok) {
        showToast(`Update check failed: ${result.error || 'Unknown error'}`);
        return;
      }
      if (result.hasUpdate) {
        dismissedUpdateVersionRef.current = null;
        setUpdateDownloadStatus('idle');
        setUpdateDownloadProgress(null);
        setUpdateDownloadError(null);
        setAvailableUpdate(result);
      } else {
        showToast(`NODE Studio is up to date (v${result.currentVersion}).`);
      }
    } catch (error) {
      showToast(`Update check failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setAppUpdateCheckPending(false);
    }
  };

  const handleDownloadAndInstallUpdate = async () => {
    if (!availableUpdate?.downloadUrl) return;
    setUpdateDownloadStatus('downloading');
    setUpdateDownloadProgress({ percent: 0, receivedBytes: 0, totalBytes: 0 });
    setUpdateDownloadError(null);
    try {
      const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
      const result = await tools.downloadAndInstallUpdate?.({
        downloadUrl: availableUpdate.downloadUrl,
        assetName: availableUpdate.assetName,
      });
      if (!result?.ok) {
        setUpdateDownloadStatus('error');
        setUpdateDownloadError(result?.error || 'Failed to download and launch installer');
        return;
      }
      setUpdateDownloadStatus('installing');
    } catch (error) {
      setUpdateDownloadStatus('error');
      setUpdateDownloadError(error instanceof Error ? error.message : String(error));
    }
  };

  const dismissUpdate = () => {
    if (availableUpdate?.latestVersion) {
      dismissedUpdateVersionRef.current = availableUpdate.latestVersion;
    }
    setAvailableUpdate(null);
    setUpdateDownloadStatus('idle');
    setUpdateDownloadProgress(null);
    setUpdateDownloadError(null);
  };

  useEffect(() => {
    if (!window.electronAPI?.isElectron) return;
    const unsubscribeProgress = window.electronAPI.onUpdateDownloadProgress?.((progress) => {
      setUpdateDownloadProgress(progress);
    });

    const runSilentCheck = async () => {
      try {
        const result = await window.electronAPI?.checkForUpdates?.();
        if (result?.ok && result.hasUpdate && result.latestVersion !== dismissedUpdateVersionRef.current) {
          setAvailableUpdate((prev) => prev ?? result);
        }
      } catch {
        // Silent background check ignores network/offline errors
      }
    };

    const startupTimer = window.setTimeout(() => {
      void runSilentCheck();
    }, 3500);
    const periodicTimer = window.setInterval(() => {
      void runSilentCheck();
    }, 4 * 60 * 60 * 1000);

    return () => {
      window.clearTimeout(startupTimer);
      window.clearInterval(periodicTimer);
      if (typeof unsubscribeProgress === 'function') unsubscribeProgress();
    };
  }, []);

  return {
    appUpdateCheckPending,
    availableUpdate,
    updateDownloadStatus,
    updateDownloadProgress,
    updateDownloadError,
    handleCheckAppUpdate,
    handleDownloadAndInstallUpdate,
    dismissUpdate,
  };
}
