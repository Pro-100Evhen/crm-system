/** Контейнер для модалок (портал), щоб z-index не ламався через вкладеність у layout */
export function getModalRoot(): HTMLElement {
  if (typeof document === 'undefined') {
    throw new Error('getModalRoot: document is undefined');
  }
  return document.getElementById('modal-root') ?? document.body;
}
