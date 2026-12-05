import { label as labelClass } from '@/styles/theme';

interface PasswordInputLabelProps {
  inputId: string;
  label?: string;
  labelClassName?: string;
  labelExtra?: React.ReactNode;
}

export default function PasswordInputLabel({
  inputId,
  label,
  labelClassName,
  labelExtra,
}: PasswordInputLabelProps) {
  if (!label && !labelExtra) {
    return null;
  }

  if (labelExtra) {
    return (
      <div className='mb-1.5 flex items-center justify-between'>
        {label ? (
          <label htmlFor={inputId} className={labelClassName ?? `${labelClass} mb-0`}>
            {label}
          </label>
        ) : null}
        {labelExtra}
      </div>
    );
  }

  return (
    <label htmlFor={inputId} className={labelClassName ?? labelClass}>
      {label}
    </label>
  );
}
