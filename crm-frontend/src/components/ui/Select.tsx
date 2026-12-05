import DropdownSelect, { type DropdownOption } from '@/components/ui/DropdownSelect';

export type SelectOption<T extends string | number = string | number> = DropdownOption<T>;

interface SelectProps<T extends string | number = string | number> {
  id?: string;
  label?: string;
  value: T | '';
  onChange: (value: T | '') => void;
  options: SelectOption<T>[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  triggerClassName?: string;
  clearable?: boolean;
  fullWidth?: boolean;
  menuPlacement?: 'bottom' | 'top';
  portaled?: boolean;
}

export default function Select<T extends string | number = string | number>({
  className = '',
  ...props
}: SelectProps<T>) {
  return <DropdownSelect {...props} className={className} />;
}
