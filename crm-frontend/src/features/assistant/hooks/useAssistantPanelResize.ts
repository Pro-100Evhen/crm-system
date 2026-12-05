import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  ASSISTANT_COMPACT_MEDIA,
  ASSISTANT_PANEL_LIMITS,
  type AssistantPanelDimensions,
} from '@/features/assistant/constants';
import { clampPanelDimensions, useAssistantStore } from '@/stores/assistantStore';

export { ASSISTANT_COMPACT_MEDIA } from '@/features/assistant/constants';

export function useAssistantPanelResize() {
  const isCompactLayout = useMediaQuery(ASSISTANT_COMPACT_MEDIA);
  const dimensions = useAssistantStore((state) => state.panelDimensions);
  const setPanelDimensions = useAssistantStore((state) => state.setPanelDimensions);
  const resetPanelSize = useAssistantStore((state) => state.resetPanelSize);
  const clampPanelToViewport = useAssistantStore((state) => state.clampPanelToViewport);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStateRef = useRef<{
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  const persist = useCallback(
    (next: AssistantPanelDimensions) => {
      setPanelDimensions(clampPanelDimensions(next));
    },
    [setPanelDimensions],
  );

  useEffect(() => {
    const onResize = () => {
      clampPanelToViewport();
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampPanelToViewport]);

  useEffect(() => {
    if (!isResizing) return;

    const onMouseMove = (event: globalThis.MouseEvent) => {
      const state = resizeStateRef.current;
      if (!state) return;

      persist({
        width: state.startWidth + (state.startX - event.clientX),
        height: state.startHeight + (state.startY - event.clientY),
      });
    };

    const onMouseUp = () => {
      resizeStateRef.current = null;
      setIsResizing(false);
      document.body.style.removeProperty('cursor');
      document.body.style.removeProperty('user-select');
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [isResizing, persist]);

  const startResize = useCallback(
    (event: ReactMouseEvent<HTMLButtonElement>) => {
      if (isCompactLayout) return;

      event.preventDefault();
      resizeStateRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        startWidth: dimensions.width,
        startHeight: dimensions.height,
      };
      setIsResizing(true);
      document.body.style.cursor = 'nwse-resize';
      document.body.style.userSelect = 'none';
    },
    [dimensions.height, dimensions.width, isCompactLayout],
  );

  const showSidebar =
    !isCompactLayout &&
    dimensions.width >= ASSISTANT_PANEL_LIMITS.sidebarMinWidth &&
    dimensions.height >= ASSISTANT_PANEL_LIMITS.sidebarMinHeight;

  return {
    dimensions,
    isCompactLayout,
    isResizing,
    startResize,
    resetSize: resetPanelSize,
    showSidebar,
  };
}
