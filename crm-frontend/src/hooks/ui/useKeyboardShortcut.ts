import { useEffect, useLayoutEffect, useRef } from 'react';

interface UseKeyboardShortcutOptions {
  enabled?: boolean;
  ctrlOrMeta?: boolean;
  preventDefault?: boolean;
}

export function useKeyboardShortcut(
  key: string,
  handler: () => void,
  { enabled = true, ctrlOrMeta = true, preventDefault = true }: UseKeyboardShortcutOptions = {},
): void {
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== key.toLowerCase()) {
        return;
      }

      if (ctrlOrMeta && !event.ctrlKey && !event.metaKey) {
        return;
      }

      if (preventDefault) {
        event.preventDefault();
      }

      handlerRef.current();
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, ctrlOrMeta, preventDefault, key]);
}
