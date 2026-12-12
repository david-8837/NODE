/** @vitest-environment jsdom */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutoProfileSwitch } from '../src/hooks/useAutoProfileSwitch';
import type { ActiveWindowInfo } from '../src/activeWindow';
import type { ProfileData } from '../src/presetLibrary';

let container: HTMLDivElement;
let root: Root;

const makeProfile = (id: string, name: string, layerCount = 2): ProfileData => ({
  id,
  name,
  color: '#0051FF',
  layers: Array.from({ length: layerCount }, (_, idx) => ({
    id: `${id}-l${idx}`,
    name: `Layer ${idx + 1}`,
  })) as unknown as ProfileData['layers'],
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  delete (window as { electronAPI?: unknown }).electronAPI;
});

describe('useAutoProfileSwitch', () => {
  it('switches app and hardware profile on active window change when enabled', async () => {
    let listener: ((info: ActiveWindowInfo) => void) | undefined;
    (window as unknown as { electronAPI: { onActiveWindowChanged: (cb: (info: ActiveWindowInfo) => void) => () => void } }).electronAPI = {
      onActiveWindowChanged: (cb) => {
        listener = cb;
        return () => {
          listener = undefined;
        };
      },
    };

    const selectProfileInApp = vi.fn();
    const requestHardwareProfile = vi.fn();
    const requestHardwareLayer = vi.fn();
    const showToast = vi.fn();
    const activeProfileIndexRef = { current: 0 };
    const profiles = [makeProfile('p1', 'Default Profile'), makeProfile('p2', 'VS Code', 3)];

    function Harness() {
      const { lastDetectedWindow } = useAutoProfileSwitch({
        autoSwitchProfile: true,
        appProfileRules: [],
        profiles,
        activeProfileIndexRef,
        activeLayerIndex: 0,
        deviceConnected: true,
        selectProfileInApp,
        requestHardwareProfile,
        requestHardwareLayer,
        showToast,
      });
      return createElement('div', { 'data-last-app': lastDetectedWindow?.processName ?? '' });
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    // Should ignore NODE studio's own window
    await act(async () => {
      listener?.({
        hwnd: '1',
        title: 'NODE studio',
        pid: 100,
        processName: 'NODE studio.exe',
        processPath: 'C:\\Program Files\\NODE studio\\NODE studio.exe',
      });
    });
    expect(selectProfileInApp).not.toHaveBeenCalled();

    // Switching to Code.exe should switch to VS Code profile (index 1, 3 layers)
    await act(async () => {
      listener?.({
        hwnd: '2',
        title: 'App.tsx - Visual Studio Code',
        pid: 200,
        processName: 'Code.exe',
        processPath: 'C:\\Users\\test\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe',
      });
    });

    expect(selectProfileInApp).toHaveBeenCalledWith(1, 3);
    expect(requestHardwareProfile).toHaveBeenCalledWith(1);
    expect(showToast).toHaveBeenCalledWith('Auto-switched to VS Code (Code.exe)');
    expect(container.firstElementChild?.getAttribute('data-last-app')).toBe('Code.exe');

    // Same window signature should not re-trigger if user manually switches away
    selectProfileInApp.mockClear();
    activeProfileIndexRef.current = 0;
    await act(async () => {
      listener?.({
        hwnd: '2',
        title: 'App.tsx - Visual Studio Code',
        pid: 200,
        processName: 'Code.exe',
        processPath: 'C:\\Users\\test\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe',
      });
    });
    expect(selectProfileInApp).not.toHaveBeenCalled();
  });

  it('tracks lastDetectedWindow without switching when autoSwitchProfile is false', async () => {
    let listener: ((info: ActiveWindowInfo) => void) | undefined;
    (window as unknown as { electronAPI: { onActiveWindowChanged: (cb: (info: ActiveWindowInfo) => void) => () => void } }).electronAPI = {
      onActiveWindowChanged: (cb) => {
        listener = cb;
        return () => {
          listener = undefined;
        };
      },
    };

    const selectProfileInApp = vi.fn();
    const requestHardwareProfile = vi.fn();
    const requestHardwareLayer = vi.fn();
    const showToast = vi.fn();
    const activeProfileIndexRef = { current: 0 };
    const profiles = [makeProfile('p1', 'Default Profile'), makeProfile('p2', 'Blender')];

    function Harness() {
      const { lastDetectedWindow } = useAutoProfileSwitch({
        autoSwitchProfile: false,
        appProfileRules: [],
        profiles,
        activeProfileIndexRef,
        activeLayerIndex: 0,
        deviceConnected: true,
        selectProfileInApp,
        requestHardwareProfile,
        requestHardwareLayer,
        showToast,
      });
      return createElement('div', { 'data-last-app': lastDetectedWindow?.processName ?? '' });
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    await act(async () => {
      listener?.({
        hwnd: '3',
        title: 'Blender 4.2',
        pid: 300,
        processName: 'blender.exe',
        processPath: 'C:\\Program Files\\Blender Foundation\\Blender\\blender.exe',
      });
    });

    expect(selectProfileInApp).not.toHaveBeenCalled();
    expect(requestHardwareProfile).not.toHaveBeenCalled();
    expect(container.firstElementChild?.getAttribute('data-last-app')).toBe('blender.exe');
  });

  it('switches the target layer of a profile when rule specifies targetLayerIndex and matches app title', async () => {
    let listener: ((info: ActiveWindowInfo) => void) | undefined;
    (window as unknown as { electronAPI: { onActiveWindowChanged: (cb: (info: ActiveWindowInfo) => void) => () => void } }).electronAPI = {
      onActiveWindowChanged: (cb) => {
        listener = cb;
        return () => {
          listener = undefined;
        };
      },
    };

    const selectProfileInApp = vi.fn();
    const requestHardwareProfile = vi.fn();
    const requestHardwareLayer = vi.fn();
    const showToast = vi.fn();
    const activeProfileIndexRef = { current: 0 };
    const profiles = [makeProfile('p1', 'Default Profile', 4)];

    function Harness() {
      useAutoProfileSwitch({
        autoSwitchProfile: true,
        appProfileRules: [
          {
            id: 'r-layer-2',
            processPattern: 'Visual Studio Code',
            targetProfileName: 'Default Profile',
            targetLayerIndex: 2,
            enabled: true,
          },
        ],
        profiles,
        activeProfileIndexRef,
        activeLayerIndex: 0,
        deviceConnected: true,
        selectProfileInApp,
        requestHardwareProfile,
        requestHardwareLayer,
        showToast,
      });
      return createElement('div');
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    await act(async () => {
      listener?.({
        hwnd: '9',
        title: 'App.tsx - Visual Studio Code',
        pid: 900,
        processName: 'Code.exe',
        processPath: 'C:\\VSCode\\Code.exe',
      });
    });

    expect(selectProfileInApp).not.toHaveBeenCalled();
    expect(requestHardwareLayer).toHaveBeenCalledWith(2);
    expect(showToast).toHaveBeenCalledWith('Auto-switched to Default Profile · Layer 3 (Code.exe)');
  });

  it('switches to fallback profile and layer when no app matches', async () => {
    let listener: ((info: ActiveWindowInfo) => void) | undefined;
    (window as unknown as { electronAPI: { onActiveWindowChanged: (cb: (info: ActiveWindowInfo) => void) => () => void } }).electronAPI = {
      onActiveWindowChanged: (cb) => {
        listener = cb;
        return () => {
          listener = undefined;
        };
      },
    };

    const selectProfileInApp = vi.fn();
    const requestHardwareProfile = vi.fn();
    const requestHardwareLayer = vi.fn();
    const showToast = vi.fn();
    const activeProfileIndexRef = { current: 1 };
    const profiles = [makeProfile('p1', 'Default Profile', 4), makeProfile('p2', 'VS Code', 2)];

    function Harness() {
      useAutoProfileSwitch({
        autoSwitchProfile: true,
        appProfileRules: [],
        autoSwitchFallbackProfile: 'Default Profile',
        autoSwitchFallbackLayer: 0,
        profiles,
        activeProfileIndexRef,
        activeLayerIndex: 1,
        deviceConnected: true,
        selectProfileInApp,
        requestHardwareProfile,
        requestHardwareLayer,
        showToast,
      });
      return createElement('div');
    }

    await act(async () => {
      root.render(createElement(Harness));
    });

    await act(async () => {
      listener?.({
        hwnd: '12',
        title: 'Untitled - Notepad',
        pid: 1200,
        processName: 'notepad.exe',
        processPath: 'C:\\Windows\\System32\\notepad.exe',
      });
    });

    expect(selectProfileInApp).toHaveBeenCalledWith(0, 4);
    expect(requestHardwareProfile).toHaveBeenCalledWith(0);
    expect(requestHardwareLayer).toHaveBeenCalledWith(0);
    expect(showToast).toHaveBeenCalledWith('Fallback to Default Profile · Layer 1');
  });
});
