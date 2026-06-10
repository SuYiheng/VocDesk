import { useEffect, useRef, useCallback } from 'react';
import { minimalFitControl } from '@/hooks/minimalFitControl';

const SIZE_EPSILON = 2;
const MINIMAL_MAX_WIDTH = 480;
const MINIMAL_CARD_PADDING = 24;

function neutralizePercentWidths(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('h1, [data-minimal-detail], [data-minimal-click]').forEach(
    (node) => {
    node.style.width = 'auto';
    node.style.minWidth = '0';
      node.style.maxWidth = `${MINIMAL_MAX_WIDTH}px`;
    }
  );
}

function materializeMeasurementContent(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-minimal-detail]').forEach((node) => {
    node.style.maxHeight = 'none';
    node.style.opacity = '1';
    node.style.visibility = 'visible';
    node.style.padding = '';
    node.style.margin = '';
    node.style.borderWidth = '';
    node.style.overflow = 'visible';
    node.style.pointerEvents = 'auto';
    node.style.transform = 'none';

    const measure = node.querySelector<HTMLElement>('[data-minimal-measure]');
    if (!measure?.textContent || node.querySelector('[data-minimal-measure-ghost]')) return;

    const ghost = document.createElement('div');
    ghost.setAttribute('data-minimal-measure-ghost', 'true');
    ghost.textContent = measure.textContent;
    ghost.style.cssText =
      'padding:12px 18px;font-size:15px;line-height:1.55;text-align:center;white-space:normal;word-break:break-word;';
    node.appendChild(ghost);
  });

  root.querySelectorAll<HTMLElement>('h1').forEach((node) => {
    node.style.whiteSpace = 'nowrap';
    node.style.textAlign = 'center';
  });
}

function measureMinimalContent(root: HTMLElement): { width: number; height: number } {
  const body = root.querySelector<HTMLElement>('[data-minimal-body]');
  if (!body) {
    return {
      width: 168 + MINIMAL_CARD_PADDING,
      height: 80 + MINIMAL_CARD_PADDING,
    };
  }

  const sandbox = document.createElement('div');
  sandbox.style.cssText =
    'position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;z-index:-1;';
  const clone = body.cloneNode(true) as HTMLElement;
  clone.style.cssText = `display:flex;flex-direction:column;align-items:stretch;width:max-content;min-width:168px;max-width:${MINIMAL_MAX_WIDTH}px;height:auto;`;
  clone.removeAttribute('data-minimal-body');
  neutralizePercentWidths(clone);
  materializeMeasurementContent(clone);
  sandbox.appendChild(clone);
  document.body.appendChild(sandbox);

  const rect = clone.getBoundingClientRect();
  const width = Math.max(168, Math.ceil(rect.width)) + MINIMAL_CARD_PADDING;
  const height = Math.max(72, Math.ceil(rect.height)) + MINIMAL_CARD_PADDING;

  document.body.removeChild(sandbox);
  return { width, height };
}

export function useMinimalWindowFit(
  enabled: boolean,
  suspended: boolean,
  deps: unknown[]
): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  const lastSize = useRef({ width: 0, height: 0 });

  const applySize = useCallback(() => {
    const el = ref.current;
    if (!enabled || suspended || !el || minimalFitControl.isPaused()) return;

    const { width, height } = measureMinimalContent(el);

    const widthStable = Math.abs(width - lastSize.current.width) < SIZE_EPSILON;
    const heightStable = Math.abs(height - lastSize.current.height) < SIZE_EPSILON;
    if (widthStable && heightStable) return;

    lastSize.current = {
      width: widthStable ? lastSize.current.width : width,
      height: heightStable ? lastSize.current.height : height,
    };
    void window.electronAPI?.fitMinimalContent?.(
      lastSize.current.width,
      lastSize.current.height
    );
  }, [enabled, suspended]);

  useEffect(() => {
    if (!enabled) {
      lastSize.current = { width: 0, height: 0 };
      return;
    }
    if (suspended) return;

    const timer = window.setTimeout(applySize, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, suspended, applySize, ...deps]);

  return ref;
}
