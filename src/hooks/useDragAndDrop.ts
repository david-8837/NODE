import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent as ReactMouseEvent,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type SetStateAction,
} from 'react';
import { useMotionValue, useSpring, type MotionValue } from 'motion/react';
import { cheatSheetCommand, cheatSheetSnapshot } from '../cheatSheet';
import { GRID_MACRO_ENCODER_SLOT } from '../deviceLayout';
import type {
  BasicTileItem,
  EncoderSubActionId,
  KeySlotId,
  LayerKeymap,
  MappingTabId,
  ProfileData,
} from '../presetLibrary';
import type { DesktopExecutionDefinition } from '../actionExecution';

export interface DraggedTileState {
  item: BasicTileItem;
  sourceTab: MappingTabId;
  fromSlotId?: KeySlotId;
  fromSubAction?: EncoderSubActionId;
  x: number;
  y: number;
}

export interface DragOverTargetState {
  slotId: KeySlotId;
  subAction?: EncoderSubActionId;
  isDisallowed?: boolean;
}

export interface DragAdvanceStep {
  id: string;
  keyLabel: string;
  mode: 'press-release' | 'press';
  delayAfterActive?: boolean;
  delayAfterMs?: string;
}

export interface UseDragAndDropOptions {
  mappingTab: MappingTabId;
  selectedEncoderSub: EncoderSubActionId | null;
  currentLayer: LayerKeymap;
  currentProfile: ProfileData;
  effectiveLayerIndex: number;
  simulationMode: boolean;
  macropadOffset: { x: number; y: number };
  setMacropadOffset: Dispatch<SetStateAction<{ x: number; y: number }>>;
  setIsDraggingMacropad: Dispatch<SetStateAction<boolean>>;
  macropadMotionX: MotionValue<number>;
  macropadMotionY: MotionValue<number>;
  clampMacropadOffset: (rawOffsetX: number, rawOffsetY: number) => { x: number; y: number };
  suppressNextClickRef: MutableRefObject<boolean>;
  advStepDragRef: MutableRefObject<{ id: string; startY: number } | null>;
  setDraggingAdvStep: Dispatch<SetStateAction<{ id: string; offsetY: number } | null>>;
  setActionAdvanceSteps: Dispatch<SetStateAction<DragAdvanceStep[]>>;
  swapMacropadSlots: (
    slotA: KeySlotId,
    slotB: KeySlotId,
    subA?: EncoderSubActionId,
    subB?: EncoderSubActionId
  ) => void;
  assignItemToSlot: (
    item: BasicTileItem,
    slotId: KeySlotId,
    subAction?: EncoderSubActionId,
    sourceTab?: MappingTabId
  ) => void;
  getEncoderActions: (item: LayerKeymap[KeySlotId]) => Partial<
    Record<
      EncoderSubActionId,
      { label: string; binding: string; execution?: DesktopExecutionDefinition }
    >
  >;
  isActionAllowedOnEncoderRotation: (params: {
    actionType?: string;
    execution?: DesktopExecutionDefinition;
    binding?: string;
  }) => { allowed: boolean; reason?: string };
}

export function useDragAndDrop({
  mappingTab,
  selectedEncoderSub,
  currentLayer,
  currentProfile,
  effectiveLayerIndex,
  simulationMode,
  macropadOffset,
  setMacropadOffset,
  setIsDraggingMacropad,
  macropadMotionX,
  macropadMotionY,
  clampMacropadOffset,
  suppressNextClickRef,
  advStepDragRef,
  setDraggingAdvStep,
  setActionAdvanceSteps,
  swapMacropadSlots,
  assignItemToSlot,
  getEncoderActions,
  isActionAllowedOnEncoderRotation,
}: UseDragAndDropOptions) {
  const [draggedTile, setDraggedTile] = useState<DraggedTileState | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<DragOverTargetState | null>(null);
  const dragOverTargetRef = useRef<DragOverTargetState | null>(null);
  const dropCheckRafRef = useRef<number | null>(null);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragTileX = useMotionValue(0);
  const dragTileY = useMotionValue(0);
  const dragSessionRef = useRef<{
    item: BasicTileItem;
    sourceTab: MappingTabId;
    fromSlotId?: KeySlotId;
    fromSubAction?: EncoderSubActionId;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    isDragging: boolean;
  } | null>(null);

  const dragRawBobY = useMotionValue(0);
  const dragRawRotate = useMotionValue(0);
  const dragSpringBobY = useSpring(dragRawBobY, {
    stiffness: 300,
    damping: 20,
    mass: 0.6,
  });
  const dragSpringRotate = useSpring(dragRawRotate, {
    stiffness: 260,
    damping: 18,
    mass: 0.65,
  });
  const dragTiltDecayTimeoutRef = useRef<number | null>(null);

  const macropadDragRef = useRef<{
    startX: number;
    startY: number;
    initialOffsetX: number;
    initialOffsetY: number;
    isMoving: boolean;
  } | null>(null);

  const isDragItemDisallowedForTarget = (
    targetSlotId: KeySlotId,
    targetSub?: EncoderSubActionId
  ): boolean => {
    const session = dragSessionRef.current;
    if (!session) return false;

    const effectiveSub =
      targetSub ||
      (targetSlotId === GRID_MACRO_ENCODER_SLOT ? selectedEncoderSub : undefined);

    if (
      targetSlotId === GRID_MACRO_ENCODER_SLOT &&
      (effectiveSub === 'cw' || effectiveSub === 'ccw')
    ) {
      if (session.fromSlotId) {
        const sourceItem = currentLayer[session.fromSlotId];
        if (session.fromSubAction) {
          const encoderActions = getEncoderActions(sourceItem);
          const subItem = encoderActions[session.fromSubAction];
          const check = isActionAllowedOnEncoderRotation({
            binding: subItem?.binding,
          });
          return !check.allowed;
        }
        const check = isActionAllowedOnEncoderRotation({
          actionType: sourceItem?.actionType,
          execution: sourceItem?.execution,
          binding: sourceItem?.binding || sourceItem?.label,
        });
        return !check.allowed;
      }

      if (session.item && !session.item.isClearIcon) {
        const actionTypeMap: Record<MappingTabId, string> = {
          Basic: 'Basic input',
          Action: 'Shortcut',
          'Multi-A': 'Multi-step action',
          'Smart-A': 'Smart Action',
        };
        const check = isActionAllowedOnEncoderRotation({
          actionType: actionTypeMap[session.sourceTab],
          execution: session.item.execution,
          binding:
            session.item.listLabel ||
            session.item.main.replace(/\n/g, ' ') ||
            'blank',
        });
        return !check.allowed;
      }
    }

    return false;
  };

  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (session) {
        const dist = Math.hypot(
          e.clientX - session.startX,
          e.clientY - session.startY
        );
        if (!session.isDragging && dist >= 4) {
          session.isDragging = true;
          suppressNextClickRef.current = true;
          dragRawRotate.jump(0);
          dragRawBobY.jump(0);
          dragSpringRotate.jump(0);
          dragSpringBobY.jump(0);
          dragTileX.jump(e.clientX);
          dragTileY.jump(e.clientY);
          setDraggedTile({
            item: session.item,
            sourceTab: session.sourceTab,
            fromSlotId: session.fromSlotId,
            fromSubAction: session.fromSubAction,
            x: e.clientX,
            y: e.clientY,
          });
        }
        if (session.isDragging) {
          const vx = e.clientX - session.lastX;
          session.lastX = e.clientX;
          session.lastY = e.clientY;

          dragTileX.set(e.clientX);
          dragTileY.set(e.clientY);

          const clampedVx = Math.max(-14, Math.min(14, vx));
          const subtleRotate = clampedVx * 0.45;
          const subtleArcY = -Math.abs(clampedVx) * 0.16;

          dragRawRotate.set(subtleRotate);
          dragRawBobY.set(subtleArcY);

          if (dragTiltDecayTimeoutRef.current) {
            window.clearTimeout(dragTiltDecayTimeoutRef.current);
          }
          dragTiltDecayTimeoutRef.current = window.setTimeout(() => {
            dragRawRotate.set(0);
            dragRawBobY.set(0);
          }, 55);

          lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
          if (dropCheckRafRef.current === null) {
            dropCheckRafRef.current = requestAnimationFrame(() => {
              dropCheckRafRef.current = null;
              const { x, y } = lastPointerPosRef.current;
              const el = document.elementFromPoint(x, y);
              const subEl = el?.closest(
                '[data-drop-encoder-sub]'
              ) as HTMLElement | null;
              if (subEl) {
                const slotId = subEl.getAttribute(
                  'data-drop-slot'
                ) as KeySlotId | null;
                const subAction = subEl.getAttribute(
                  'data-drop-encoder-sub'
                ) as EncoderSubActionId | null;
                if (slotId && subAction) {
                  const isDisallowed = isDragItemDisallowedForTarget(slotId, subAction);
                  if (
                    dragOverTargetRef.current?.slotId !== slotId ||
                    dragOverTargetRef.current?.subAction !== subAction ||
                    dragOverTargetRef.current?.isDisallowed !== isDisallowed
                  ) {
                    const next = { slotId, subAction, isDisallowed };
                    dragOverTargetRef.current = next;
                    setDragOverTarget(next);
                  }
                  return;
                }
              }
              const slotEl = el?.closest('[data-drop-slot]') as HTMLElement | null;
              if (slotEl) {
                const slotId = slotEl.getAttribute(
                  'data-drop-slot'
                ) as KeySlotId | null;
                if (slotId) {
                  const isDisallowed = isDragItemDisallowedForTarget(slotId);
                  if (
                    dragOverTargetRef.current?.slotId !== slotId ||
                    dragOverTargetRef.current?.subAction !== undefined ||
                    dragOverTargetRef.current?.isDisallowed !== isDisallowed
                  ) {
                    const next = { slotId, isDisallowed };
                    dragOverTargetRef.current = next;
                    setDragOverTarget(next);
                  }
                  return;
                }
              }
              if (dragOverTargetRef.current !== null) {
                dragOverTargetRef.current = null;
                setDragOverTarget(null);
              }
            });
          }
        }
        return;
      }

      const advDrag = advStepDragRef.current;
      if (advDrag) {
        const dy = e.clientY - advDrag.startY;
        const swapThreshold = 54;
        if (Math.abs(dy) >= swapThreshold) {
          const dir = dy > 0 ? 1 : -1;
          let didSwap = false;
          setActionAdvanceSteps((prev) => {
            const idx = prev.findIndex((s) => s.id === advDrag.id);
            const targetIdx = idx + dir;
            if (idx === -1 || targetIdx < 0 || targetIdx >= prev.length) {
              return prev;
            }
            didSwap = true;
            const next = [...prev];
            const [moved] = next.splice(idx, 1);
            next.splice(targetIdx, 0, moved);
            return next;
          });
          if (didSwap) {
            advDrag.startY += dir * swapThreshold;
          }
        }
        setDraggingAdvStep({
          id: advDrag.id,
          offsetY: e.clientY - advDrag.startY,
        });
        return;
      }

      const padDrag = macropadDragRef.current;
      if (padDrag) {
        const dx = e.clientX - padDrag.startX;
        const dy = e.clientY - padDrag.startY;
        if (!padDrag.isMoving && Math.hypot(dx, dy) >= 4) {
          padDrag.isMoving = true;
          suppressNextClickRef.current = true;
          setIsDraggingMacropad(true);
        }
        if (padDrag.isMoving) {
          const nextClamped = clampMacropadOffset(
            padDrag.initialOffsetX + dx,
            padDrag.initialOffsetY + dy
          );
          macropadMotionX.set(nextClamped.x);
          macropadMotionY.set(nextClamped.y);
        }
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      if (advStepDragRef.current) {
        advStepDragRef.current = null;
        setDraggingAdvStep(null);
      }

      if (dropCheckRafRef.current !== null) {
        cancelAnimationFrame(dropCheckRafRef.current);
        dropCheckRafRef.current = null;
      }
      dragOverTargetRef.current = null;

      if (macropadDragRef.current) {
        if (macropadDragRef.current.isMoving) {
          const finalX = macropadMotionX.get();
          const finalY = macropadMotionY.get();
          setMacropadOffset({ x: finalX, y: finalY });
          setTimeout(() => {
            suppressNextClickRef.current = false;
          }, 40);
        }
        macropadDragRef.current = null;
        setIsDraggingMacropad(false);
      }

      const session = dragSessionRef.current;
      if (!session) return;
      if (dragTiltDecayTimeoutRef.current) {
        window.clearTimeout(dragTiltDecayTimeoutRef.current);
      }
      if (session.isDragging) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const subEl = el?.closest('[data-drop-encoder-sub]') as HTMLElement | null;
        if (subEl) {
          const slotId = subEl.getAttribute('data-drop-slot') as KeySlotId | null;
          const subAction = subEl.getAttribute(
            'data-drop-encoder-sub'
          ) as EncoderSubActionId | null;
          if (slotId && subAction) {
            if (session.fromSlotId) {
              swapMacropadSlots(
                session.fromSlotId,
                slotId,
                session.fromSubAction,
                subAction
              );
            } else {
              assignItemToSlot(
                session.item,
                slotId,
                subAction,
                session.sourceTab
              );
            }
          }
        } else {
          const slotEl = el?.closest('[data-drop-slot]') as HTMLElement | null;
          if (slotEl) {
            const slotId = slotEl.getAttribute('data-drop-slot') as KeySlotId | null;
            if (slotId) {
              if (session.fromSlotId) {
                swapMacropadSlots(
                  session.fromSlotId,
                  slotId,
                  session.fromSubAction,
                  undefined
                );
              } else {
                assignItemToSlot(
                  session.item,
                  slotId,
                  undefined,
                  session.sourceTab
                );
              }
            }
          }
        }
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 40);
      }
      dragSessionRef.current = null;
      setDraggedTile(null);
      setDragOverTarget(null);
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
    };
  });

  const handleStartTileDrag = (
    e: ReactPointerEvent,
    item: BasicTileItem,
    sourceTab: MappingTabId = mappingTab
  ) => {
    if (e.button !== 0) return;
    dragSessionRef.current = {
      item,
      sourceTab,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      isDragging: false,
    };
  };

  const handleStartMacropadMove = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (dragSessionRef.current) return;
    macropadDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialOffsetX: macropadOffset.x,
      initialOffsetY: macropadOffset.y,
      isMoving: false,
    };
  };

  const handleStartMacropadKeyDrag = (
    e: ReactPointerEvent,
    slotId: KeySlotId,
    subAction?: EncoderSubActionId
  ) => {
    if (e.button !== 0) return;
    if (
      simulationMode &&
      !subAction &&
      slotId !== GRID_MACRO_ENCODER_SLOT &&
      cheatSheetCommand(currentLayer[slotId]?.binding) === 'hold-start'
    ) {
      const command = window.electronAPI?.commandCheatSheet;
      if (!command) return;
      void window.electronAPI?.updateCheatSheet?.(
        cheatSheetSnapshot(currentProfile, effectiveLayerIndex)
      );
      void command('hold-start', 'simulation');
      const pointerId = e.pointerId;
      const release = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', release);
        void command('hold-end', 'simulation');
      };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      return;
    }
    if (slotId === GRID_MACRO_ENCODER_SLOT && !subAction) return;

    const assignment = currentLayer[slotId];
    if (
      !subAction &&
      !assignment?.iconId &&
      (!assignment?.label ||
        assignment.label === '—' ||
        assignment.binding === 'blank')
    ) {
      return;
    }

    let displayLabel = assignment?.label || slotId.toUpperCase();
    let displayBinding = assignment?.binding || displayLabel;
    let displayExecution = assignment?.execution;

    if (subAction && slotId === GRID_MACRO_ENCODER_SLOT) {
      const actions = getEncoderActions(assignment);
      const subEntry = actions[subAction];
      if (!subEntry || subEntry.label === '—' || subEntry.binding === 'blank') {
        return;
      }
      displayLabel = subEntry.label || subAction.toUpperCase();
      displayBinding = subEntry.binding || displayLabel;
      displayExecution = subEntry.execution;
    }

    const previewItem: BasicTileItem = {
      id: `macropad-drag-${slotId}-${subAction || 'main'}`,
      main: displayLabel,
      macropadLabel: displayLabel,
      listLabel: displayBinding,
      iconId: subAction ? undefined : assignment?.iconId,
      execution: displayExecution,
    };

    dragSessionRef.current = {
      item: previewItem,
      sourceTab: 'Basic',
      fromSlotId: slotId,
      fromSubAction: subAction,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      isDragging: false,
    };
  };

  return {
    draggedTile,
    dragOverTarget,
    dragTileX,
    dragTileY,
    dragSpringBobY,
    dragSpringRotate,
    handleStartTileDrag,
    handleStartMacropadMove,
    handleStartMacropadKeyDrag,
  };
}
