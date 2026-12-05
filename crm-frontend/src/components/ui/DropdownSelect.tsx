import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown } from 'lucide-react';

import { CRM_SELECT_LABEL_CLASS } from '@/utils/crmSelectStyles';
import { getModalRoot } from '@/utils/modalRoot';

export interface DropdownOption<T extends string | number = string | number> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface DropdownSelectProps<T extends string | number = string | number> {
  id?: string;
  label?: string;
  value: T | '';
  onChange: (value: T | '') => void;
  options: DropdownOption<T>[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  triggerClassName?: string;
  /** When false, user must pick one of the listed options (no “clear” row). */
  clearable?: boolean;
  /** Stretch trigger to container width (default). Turn off for compact toolbars. */
  fullWidth?: boolean;
  /** Open menu above or below the trigger. */
  menuPlacement?: 'bottom' | 'top';
  /** Render menu in a portal to avoid clipping inside overflow containers. */
  portaled?: boolean;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

function computeMenuPosition(
  trigger: HTMLButtonElement,
  placement: 'bottom' | 'top',
  align: 'left' | 'right',
): MenuPosition {
  const rect = trigger.getBoundingClientRect();
  const gap = 8;
  const viewportPadding = 12;
  const menuWidth = Math.max(rect.width, 192);
  let left = align === 'right' ? rect.right - menuWidth : rect.left;
  left = Math.max(viewportPadding, Math.min(left, window.innerWidth - menuWidth - viewportPadding));
  const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
  const spaceAbove = rect.top - viewportPadding;
  const openUp =
    placement === 'top' || (placement === 'bottom' && spaceBelow < 180 && spaceAbove > spaceBelow);
  const maxHeight = Math.max(120, Math.min(256, openUp ? spaceAbove - gap : spaceBelow - gap));

  if (openUp) {
    return {
      bottom: window.innerHeight - rect.top + gap,
      left,
      width: menuWidth,
      maxHeight,
    };
  }

  return {
    top: rect.bottom + gap,
    left,
    width: menuWidth,
    maxHeight,
  };
}

const MENU_CLASS =
  'dropdown-menu-surface max-h-64 overflow-y-auto overscroll-contain rounded-lg border border-[var(--color-border)] py-1 dark:border-white/12';

export default function DropdownSelect<T extends string | number = string | number>({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  className = '',
  disabled = false,
  align = 'left',
  triggerClassName = '',
  clearable = true,
  fullWidth = true,
  menuPlacement = 'bottom',
  portaled = true,
}: DropdownSelectProps<T>) {
  const { t } = useTranslation();
  const resolvedPlaceholder = placeholder ?? t('common.select');
  const autoId = useId();
  const controlId = id ?? autoId;
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);
  const displayLabel = selected?.label ?? resolvedPlaceholder;

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    setMenuPosition(computeMenuPosition(trigger, menuPlacement, align));
  }, [align, menuPlacement]);

  useLayoutEffect(() => {
    if (!open || !portaled) {
      setMenuPosition(null);
      return;
    }

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [open, portaled, updateMenuPosition]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const pick = (next: T | '') => {
    onChange(next);
    setOpen(false);
  };

  const renderOptions = () => (
    <>
      {clearable && resolvedPlaceholder ? (
        <button
          type='button'
          role='option'
          aria-selected={value === ''}
          onClick={() => pick('')}
          className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition-colors ${
            value === ''
              ? 'bg-[var(--color-dropdown-active)] text-blue-700 dark:text-blue-300'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
          }`}
        >
          <span>{resolvedPlaceholder}</span>
          {value === '' ? (
            <Check size={14} className='shrink-0 text-blue-600 dark:text-blue-400' />
          ) : null}
        </button>
      ) : null}
      {options.map((opt) => {
        const active = opt.value === value;
        const isDisabled = opt.disabled === true;
        return (
          <button
            key={String(opt.value)}
            type='button'
            role='option'
            aria-selected={active}
            aria-disabled={isDisabled}
            disabled={isDisabled}
            onClick={() => {
              if (!isDisabled) {
                pick(opt.value);
              }
            }}
            className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition-colors ${
              isDisabled
                ? 'cursor-not-allowed text-[var(--color-text-muted)] opacity-50'
                : active
                  ? 'bg-[var(--color-dropdown-active)] text-blue-700 dark:text-blue-300'
                  : 'cursor-pointer text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
            }`}
          >
            <span className='min-w-0'>
              <span className='block truncate font-medium'>{opt.label}</span>
              {opt.description ? (
                <span className='block truncate text-xs text-[var(--color-text-muted)]'>
                  {opt.description}
                </span>
              ) : null}
            </span>
            {active ? (
              <Check size={14} className='shrink-0 text-blue-600 dark:text-blue-400' />
            ) : null}
          </button>
        );
      })}
    </>
  );

  const portaledMenu =
    open && portaled && menuPosition ? (
      <div
        ref={menuRef}
        data-dropdown-portal-menu
        role='listbox'
        aria-labelledby={controlId}
        style={{
          position: 'fixed',
          ...(menuPosition.top != null ? { top: menuPosition.top } : {}),
          ...(menuPosition.bottom != null ? { bottom: menuPosition.bottom } : {}),
          left: menuPosition.left,
          width: menuPosition.width,
          maxHeight: menuPosition.maxHeight,
          zIndex: 'var(--z-dropdown)',
        }}
        className={MENU_CLASS}
      >
        {renderOptions()}
      </div>
    ) : null;

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      {label ? (
        <label htmlFor={controlId} className={CRM_SELECT_LABEL_CLASS}>
          {label}
        </label>
      ) : null}
      <button
        ref={triggerRef}
        id={controlId}
        type='button'
        disabled={disabled}
        aria-haspopup='listbox'
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          fullWidth ? 'w-full' : 'w-auto'
        } ${
          open
            ? 'border-blue-300 bg-[var(--color-dropdown-active)] text-[var(--color-text-primary)] dark:border-blue-400/40'
            : 'border-[var(--color-border)] bg-[var(--color-dropdown-surface)] text-[var(--color-text-secondary)] hover:border-blue-300 hover:bg-[var(--color-hover-surface)] dark:border-white/12 dark:hover:border-blue-400/35'
        } ${triggerClassName}`}
      >
        <span className={`truncate text-left ${selected ? '' : 'text-[var(--color-text-muted)]'}`}>
          {displayLabel}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[var(--color-text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && !portaled ? (
        <div
          ref={menuRef}
          role='listbox'
          aria-labelledby={controlId}
          className={`absolute z-[var(--z-dropdown)] w-full min-w-[12rem] ${MENU_CLASS} ${
            menuPlacement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {renderOptions()}
        </div>
      ) : null}

      {portaledMenu ? createPortal(portaledMenu, getModalRoot()) : null}
    </div>
  );
}
