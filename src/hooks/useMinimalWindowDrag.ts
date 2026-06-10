import { useEffect, useRef, type RefObject } from 'react';
import { minimalFitControl } from '@/hooks/minimalFitControl';

const DRAG_THRESHOLD = 5;

export function useMinimalWindowDrag(
  enabled: boolean,
  targetRef: RefObject<HTMLElement | null>,
  onClickReveal: () => void
) {
  const stateRef = useRef({
    active: false,
    moved: false,
    locked: false,
    revealOnClick: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (!enabled) {
      minimalFitControl.forceResume();
      return;
    }

    const el = targetRef.current;
    if (!el) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      stateRef.current = {
        active: true,
        moved: false,
        locked: false,
        revealOnClick: Boolean((e.target as Element).closest('[data-minimal-click]')),
        startX: e.screenX,
        startY: e.screenY,
        lastX: e.screenX,
        lastY: e.screenY,
      };
      el.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.active) return;

      const dx = e.screenX - stateRef.current.lastX;
      const dy = e.screenY - stateRef.current.lastY;

      if (
        !stateRef.current.moved &&
        Math.hypot(e.screenX - stateRef.current.startX, e.screenY - stateRef.current.startY) >=
          DRAG_THRESHOLD
      ) {
        stateRef.current.moved = true;
        if (!stateRef.current.locked) {
          stateRef.current.locked = true;
          minimalFitControl.pause();
        }
      }

      if (stateRef.current.moved) {
        void window.electronAPI?.moveWindowBy?.(dx, dy);
        stateRef.current.lastX = e.screenX;
        stateRef.current.lastY = e.screenY;
      }
    };

    const finishPointer = (e: PointerEvent) => {
      if (!stateRef.current.active) return;

      const wasClick = !stateRef.current.moved;
      stateRef.current.active = false;
      stateRef.current.locked = false;
      minimalFitControl.resume();

      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }

      if (wasClick && stateRef.current.revealOnClick) {
        onClickReveal();
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', finishPointer);
    el.addEventListener('pointercancel', finishPointer);

    return () => {
      minimalFitControl.forceResume();
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', finishPointer);
      el.removeEventListener('pointercancel', finishPointer);
    };
  }, [enabled, targetRef, onClickReveal]);
}
