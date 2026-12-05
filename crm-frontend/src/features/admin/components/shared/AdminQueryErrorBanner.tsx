import { AlertCircle } from 'lucide-react';

interface AdminQueryErrorBannerProps {
  message: string;
}

export default function AdminQueryErrorBanner({ message }: AdminQueryErrorBannerProps) {
  return (
    <div className='flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700'>
      <AlertCircle size={20} />
      <span className='text-sm font-medium'>{message}</span>
    </div>
  );
}
