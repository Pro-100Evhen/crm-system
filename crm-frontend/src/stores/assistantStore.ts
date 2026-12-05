import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  ASSISTANT_PANEL_LIMITS,
  ASSISTANT_PANEL_STORAGE_KEY,
  type AssistantPanelDimensions,
} from '@/features/assistant/constants';
import type { AssistantMessage } from '@/types/assistant';
import { createLegacyAwareStorage } from '@/stores/legacyStorage';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getViewportLimits() {
  if (typeof window === 'undefined') {
    return {
      maxWidth: ASSISTANT_PANEL_LIMITS.maxWidth,
      maxHeight: ASSISTANT_PANEL_LIMITS.maxHeight,
    };
  }

  return {
    maxWidth: Math.min(ASSISTANT_PANEL_LIMITS.maxWidth, window.innerWidth - 24),
    maxHeight: Math.min(ASSISTANT_PANEL_LIMITS.maxHeight, window.innerHeight - 96),
  };
}

export function clampPanelDimensions(
  dimensions: AssistantPanelDimensions,
): AssistantPanelDimensions {
  const { maxWidth, maxHeight } = getViewportLimits();

  return {
    width: clamp(dimensions.width, ASSISTANT_PANEL_LIMITS.minWidth, maxWidth),
    height: clamp(dimensions.height, ASSISTANT_PANEL_LIMITS.minHeight, maxHeight),
  };
}

function defaultPanelDimensions(): AssistantPanelDimensions {
  return clampPanelDimensions({
    width: ASSISTANT_PANEL_LIMITS.defaultWidth,
    height: ASSISTANT_PANEL_LIMITS.defaultHeight,
  });
}

interface AssistantState {
  messages: AssistantMessage[];
  panelDimensions: AssistantPanelDimensions;
  addMessage: (message: AssistantMessage) => void;
  appendMessages: (messages: AssistantMessage[]) => void;
  clearMessages: () => void;
  setPanelDimensions: (dimensions: AssistantPanelDimensions) => void;
  resetPanelSize: () => void;
  clampPanelToViewport: () => void;
}

export const useAssistantStore = create<AssistantState>()(
  persist(
    (set, get) => ({
      messages: [],
      panelDimensions: defaultPanelDimensions(),

      addMessage: (message) =>
        set((state) => ({
          messages: [...state.messages, message],
        })),

      appendMessages: (messages) =>
        set((state) => ({
          messages: [...state.messages, ...messages],
        })),

      clearMessages: () => set({ messages: [] }),

      setPanelDimensions: (dimensions) =>
        set({ panelDimensions: clampPanelDimensions(dimensions) }),

      resetPanelSize: () =>
        set({
          panelDimensions: defaultPanelDimensions(),
        }),

      clampPanelToViewport: () => {
        const { panelDimensions } = get();
        set({ panelDimensions: clampPanelDimensions(panelDimensions) });
      },
    }),
    {
      name: ASSISTANT_PANEL_STORAGE_KEY,
      storage: createJSONStorage(() => createLegacyAwareStorage()),
      partialize: (state) => ({ panelDimensions: state.panelDimensions }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.panelDimensions = clampPanelDimensions(state.panelDimensions);
        }
      },
    },
  ),
);
