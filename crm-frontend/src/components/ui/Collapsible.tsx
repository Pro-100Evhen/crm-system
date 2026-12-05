import { useEffect, useState, type ReactNode } from 'react';

import { MOTION_COLLAPSIBLE_MS } from '@/styles/motion';

interface CollapsibleProps {
  open: boolean;
  children: ReactNode;
  className?: string;
  /** Mount children on first open; keep mounted through close animation. */
  lazy?: boolean;
}

export default function Collapsible({
  open,
  children,
  className = '',
  lazy = false,
}: CollapsibleProps) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
    }
  }, [open]);

  useEffect(() => {
    if (!open && mounted && lazy) {
      const timeout = window.setTimeout(() => setMounted(false), MOTION_COLLAPSIBLE_MS);
      return () => window.clearTimeout(timeout);
    }
  }, [open, mounted, lazy]);

  return (
    <div
      className={`collapsible-grid ${open ? ' collapsible-grid--open' : ''}${className ? ` ${className}` : ''}`}
      aria-hidden={!open}
    >
      <div className='collapsible-grid__inner'>{lazy ? (mounted ? children : null) : children}</div>
    </div>
  );
}
