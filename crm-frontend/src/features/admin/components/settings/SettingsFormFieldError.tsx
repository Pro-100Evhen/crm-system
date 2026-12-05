interface SettingsFormFieldErrorProps {
  message?: string;
}

export default function SettingsFormFieldError({ message }: SettingsFormFieldErrorProps) {
  if (!message) {
    return null;
  }

  return <p className='mt-1 text-xs text-red-600'>{message}</p>;
}
