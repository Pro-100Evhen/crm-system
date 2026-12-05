import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import PasswordInputLabel from '@/components/ui/lib/PasswordInputLabel';
import { input } from '@/styles/theme';

export interface PasswordInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type'
> {
  label?: string;
  labelClassName?: string;
  labelExtra?: React.ReactNode;
}

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { id, label, labelClassName, labelExtra, className, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const toggleLabel = showPassword
    ? t('PasswordInput.hidePassword')
    : t('PasswordInput.showPassword');

  return (
    <div>
      <PasswordInputLabel
        inputId={inputId}
        label={label}
        labelClassName={labelClassName}
        labelExtra={labelExtra}
      />

      <div className='relative'>
        <input
          ref={ref}
          id={inputId}
          type={showPassword ? 'text' : 'password'}
          aria-label={ariaLabel ?? label}
          className={`${input} pr-12 ${className ?? ''}`}
          {...rest}
        />
        <button
          type='button'
          onClick={() => setShowPassword((visible) => !visible)}
          aria-label={toggleLabel}
          className='absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 transition-colors'
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
});

export default PasswordInput;
