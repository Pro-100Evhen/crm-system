import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { btnPrimary } from '@/styles/theme';

const messageSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

type MessageFormValues = z.infer<typeof messageSchema>;

interface AssistantChatFormProps {
  open: boolean;
  isSending: boolean;
  inputResetKey: number;
  onSend: (message: string) => Promise<void>;
}

export default function AssistantChatForm({
  open,
  isSending,
  inputResetKey,
  onSend,
}: AssistantChatFormProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: { message: '' },
  });

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 280);
    }
  }, [open]);

  useEffect(() => {
    reset();
  }, [inputResetKey, reset]);

  const submit = handleSubmit(async (values) => {
    await onSend(values.message);
    reset();
  });

  const isDisabled = isSending || isSubmitting;

  return (
    <form onSubmit={submit} className='border-t border-slate-100 p-3 bg-white shrink-0'>
      <div className='flex items-end gap-2'>
        <textarea
          {...register('message')}
          ref={(el) => {
            register('message').ref(el);
            inputRef.current = el;
          }}
          rows={1}
          placeholder={t('Assistant.placeholder')}
          disabled={isDisabled}
          className='assistant-chat-input w-full resize-none rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:opacity-50 min-h-[44px] max-h-28 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/25'
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
        />
        <button
          type='submit'
          disabled={isDisabled}
          className={`${btnPrimary} px-3 py-2.5 shrink-0 shadow-md shadow-indigo-600/25`}
          aria-label={t('Assistant.send')}
        >
          {isSending ? <Loader2 size={18} className='animate-spin' /> : <Send size={18} />}
        </button>
      </div>
    </form>
  );
}
