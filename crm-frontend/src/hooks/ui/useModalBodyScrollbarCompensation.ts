import { useEffect } from 'react';

let openCount = 0;
let savedPaddingRight = '';

function getScrollbarWidth(): number {
  if (typeof window === 'undefined') {
    return 0;
  }
  return window.innerWidth - document.documentElement.clientWidth;
}

/**
 * Компенсує зникнення системного скроллбара при відкритті модалок (overflow: hidden на body),
 * щоб контент не зміщувався горизонтально. Підтримує кілька одночасно відкритих модалок.
 */
export function useModalBodyScrollbarCompensation(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const w = getScrollbarWidth();
    if (w <= 0) {
      return;
    }
    if (openCount === 0) {
      savedPaddingRight = document.body.style.paddingRight;
      document.body.style.paddingRight = `${w}px`;
    }
    openCount += 1;
    return () => {
      openCount -= 1;
      if (openCount <= 0) {
        openCount = 0;
        document.body.style.paddingRight = savedPaddingRight;
        savedPaddingRight = '';
      }
    };
  }, [isOpen]);
}
