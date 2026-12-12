import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { MappingTabId } from '../presetLibrary';

export interface ActionRecorderToken {
  id: string;
  label: string;
  kind: 'text' | 'modifier' | 'special';
}

export interface UseKeyRecorderOptions {
  creatorModalTab: Exclude<MappingTabId, 'Basic'> | null;
  actionAdvanceMode: boolean;
  actionRecordingStatus: 'idle' | 'recording' | 'confirmed';
  setActionTokens: Dispatch<SetStateAction<ActionRecorderToken[]>>;
}

export function useKeyRecorder({
  creatorModalTab,
  actionAdvanceMode,
  actionRecordingStatus,
  setActionTokens,
}: UseKeyRecorderOptions) {
  const lastBackspaceTimeRef = useRef<number>(0);

  useEffect(() => {
    if (
      creatorModalTab !== 'Action' ||
      actionAdvanceMode ||
      actionRecordingStatus !== 'recording'
    ) {
      return;
    }

    const handleActionKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (
        e.repeat &&
        (e.key === 'Control' ||
          e.key === 'Shift' ||
          e.key === 'Alt' ||
          e.key === 'Meta' ||
          e.key === 'CapsLock' ||
          e.key === 'NumLock')
      ) {
        return;
      }

      if (e.key === 'Backspace') {
        const now = Date.now();
        const isDoubleTap = now - lastBackspaceTimeRef.current < 420;
        lastBackspaceTimeRef.current = now;

        setActionTokens((prev) => {
          const lastToken = prev[prev.length - 1];
          if (
            isDoubleTap ||
            (lastToken &&
              lastToken.kind === 'special' &&
              lastToken.label === 'backspace')
          ) {
            return [];
          }
          if (lastToken && lastToken.kind === 'text') {
            if (lastToken.label.length <= 1) {
              return [];
            }
            return [
              ...prev.slice(0, -1),
              {
                ...lastToken,
                label: lastToken.label.slice(0, -1),
              },
            ];
          }
          return [
            ...prev,
            {
              id: `tok-${now}-${Math.random()}`,
              label: 'backspace',
              kind: 'special',
            },
          ];
        });
        return;
      }

      lastBackspaceTimeRef.current = 0;

      if (
        e.key === 'Control' ||
        e.key === 'Meta' ||
        e.key === 'Shift' ||
        e.key === 'Alt'
      ) {
        const modLabel =
          e.key === 'Control'
            ? 'ctrl'
            : e.key === 'Meta'
            ? 'win'
            : e.key === 'Shift'
            ? 'shift'
            : 'alt';

        setActionTokens((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.kind === 'modifier' && last.label === modLabel) {
            return prev;
          }
          return [
            ...prev,
            {
              id: `tok-${Date.now()}-${Math.random()}`,
              label: modLabel,
              kind: 'modifier',
            },
          ];
        });
        return;
      }

      if (e.code === 'CapsLock' || e.key === 'CapsLock') {
        setActionTokens((prev) => [
          ...prev,
          {
            id: `tok-${Date.now()}-${Math.random()}`,
            label: 'caps lock',
            kind: 'special',
          },
        ]);
        return;
      }
      if (e.code === 'NumLock' || e.key === 'NumLock') {
        setActionTokens((prev) => [
          ...prev,
          {
            id: `tok-${Date.now()}-${Math.random()}`,
            label: 'num lock',
            kind: 'special',
          },
        ]);
        return;
      }

      if (e.code.startsWith('Numpad') || e.location === 3) {
        const numpadMap: Record<string, string> = {
          Numpad0: 'num 0',
          Numpad1: 'num 1',
          Numpad2: 'num 2',
          Numpad3: 'num 3',
          Numpad4: 'num 4',
          Numpad5: 'num 5',
          Numpad6: 'num 6',
          Numpad7: 'num 7',
          Numpad8: 'num 8',
          Numpad9: 'num 9',
          NumpadAdd: 'num +',
          NumpadSubtract: 'num -',
          NumpadMultiply: 'num *',
          NumpadDivide: 'num /',
          NumpadDecimal: 'num .',
          NumpadEnter: 'num enter',
        };
        const npLabel = numpadMap[e.code] || `num ${e.key.toLowerCase()}`;
        setActionTokens((prev) => [
          ...prev,
          {
            id: `tok-${Date.now()}-${Math.random()}`,
            label: npLabel,
            kind: 'special',
          },
        ]);
        return;
      }

      if (e.key.length > 1) {
        const specialMap: Record<string, string> = {
          Enter: 'enter',
          Tab: 'tab',
          Escape: 'esc',
          Delete: 'delete',
          Insert: 'insert',
          Home: 'home',
          End: 'end',
          PageUp: 'page up',
          PageDown: 'page down',
          ArrowUp: 'up',
          ArrowDown: 'down',
          ArrowLeft: 'left',
          ArrowRight: 'right',
        };
        const spLabel = specialMap[e.key] || e.key.toLowerCase();
        setActionTokens((prev) => [
          ...prev,
          {
            id: `tok-${Date.now()}-${Math.random()}`,
            label: spLabel,
            kind: 'special',
          },
        ]);
        return;
      }

      if (e.key === ' ') {
        setActionTokens((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.kind === 'text') {
            return prev;
          }
          return [
            ...prev,
            {
              id: `tok-${Date.now()}-${Math.random()}`,
              label: 'space',
              kind: 'special',
            },
          ];
        });
        return;
      }

      const char = e.key;
      setActionTokens((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.kind === 'text') {
          const prevBeforeLast = prev[prev.length - 2];
          const isSingleKeyAfterModifier =
            last.label.length === 1 &&
            prevBeforeLast &&
            prevBeforeLast.kind === 'modifier' &&
            (e.ctrlKey || e.metaKey || e.altKey);
          if (!isSingleKeyAfterModifier) {
            return [
              ...prev.slice(0, -1),
              {
                ...last,
                label: last.label + char,
              },
            ];
          }
        }
        return [
          ...prev,
          {
            id: `tok-${Date.now()}-${Math.random()}`,
            label: char,
            kind: 'text',
          },
        ];
      });
    };

    window.addEventListener('keydown', handleActionKeyDown);
    return () => {
      window.removeEventListener('keydown', handleActionKeyDown);
    };
  }, [creatorModalTab, actionAdvanceMode, actionRecordingStatus, setActionTokens]);
}
