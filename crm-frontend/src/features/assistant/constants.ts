export const ASSISTANT_COMPACT_MEDIA = '(max-width: 639px)';

export const ASSISTANT_PANEL_LIMITS = {
  minWidth: 300,
  minHeight: 360,
  maxWidth: 640,
  maxHeight: 820,
  defaultWidth: 420,
  defaultHeight: 560,
  sidebarMinWidth: 480,
  sidebarMinHeight: 440,
} as const;

export const ASSISTANT_PANEL_STORAGE_KEY = 'crm-assistant-panel-dimensions';

export interface AssistantPanelDimensions {
  width: number;
  height: number;
}
