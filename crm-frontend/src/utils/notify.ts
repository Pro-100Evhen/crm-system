import { isPasswordResetRequiredMessage } from '@/errors/passwordResetErrors';

export type NotifyVariant = 'success' | 'error' | 'info';

function getToastRoot(): HTMLDivElement {
  let root = document.getElementById('app-toast-root') as HTMLDivElement | null;
  if (!root) {
    root = document.createElement('div');
    root.id = 'app-toast-root';
    root.className =
      'fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none max-w-sm';
    document.body.appendChild(root);
  }
  return root;
}

const variantClasses: Record<NotifyVariant, string> = {
  success: 'bg-emerald-600/95 border-emerald-400/30 text-white',
  error: 'bg-red-600/95 border-red-400/30 text-white',
  info: 'bg-[var(--color-surface-elevated)] border-[var(--color-border)] text-[var(--color-text-secondary)] shadow-lg',
};

const visibleMessages = new Set<string>();

export function notify(message: string, variant: NotifyVariant = 'error', durationMs = 5000): void {
  if (variant === 'error' && isPasswordResetRequiredMessage(message)) {
    return;
  }

  if (visibleMessages.has(message)) {
    return;
  }

  visibleMessages.add(message);
  const root = getToastRoot();
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto px-4 py-3 rounded-xl border text-sm font-semibold shadow-lg ${variantClasses[variant]}`;
  toast.textContent = message;
  root.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add('opacity-0', 'transition-opacity', 'duration-300');
    window.setTimeout(() => {
      toast.remove();
      visibleMessages.delete(message);
    }, 300);
  }, durationMs);
}

export const toast = {
  success: (message: string, durationMs = 4000) => notify(message, 'success', durationMs),
  error: (message: string, durationMs = 5000) => notify(message, 'error', durationMs),
  info: (message: string, durationMs = 5000) => notify(message, 'info', durationMs),
};
